import { NextResponse, type NextRequest } from "next/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { PutObjectCommand, getB2Bucket, getB2Client, isB2Configured } from "@/lib/storage/b2Client";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/require-admin-api";
import { z } from "zod";
import { isUploadedCoverPath } from "@/lib/catalog-assets";
import {
  TESTIMONIAL_IMAGE_TYPES,
  TESTIMONIAL_MAX_IMAGE_BYTES,
  TESTIMONIAL_MAX_VIDEO_BYTES,
  TESTIMONIAL_VIDEO_TYPES,
  isTestimonialKey,
} from "@/lib/testimonials/assets";

const MAX_PDF_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_PREVIEW_SIZE = 10 * 1024 * 1024; // 10MB per page
// Raw pre-compression cap — the finalize step in upload-rental-pages
// re-encodes anything over 1.5MB down to a small JPEG right after this
// upload lands in B2, so this only needs to be generous enough for an
// uncompressed scan/export, not the size actually kept long-term.
const MAX_RENTAL_PAGE_SIZE = 30 * 1024 * 1024; // 30MB per page, pre-compression

const MAX_COVER_SIZE = 5 * 1024 * 1024; // 5MB, already compressed in the browser

const requestSchema = z
  .object({
    kind: z.enum(["pdf", "preview", "rental", "cover", "testimonial"]),
    productId: z.string().min(1).optional(),
    // Category covers belong to a category instead of a book.
    categoryId: z.string().min(1).optional(),
    // Bundle covers belong to a bundle instead of a book.
    bundleId: z.string().min(1).optional(),
    key: z.string().min(1),
    contentType: z.string().min(1),
    fileSize: z.number().int().min(0),
  })
  .refine((body) =>
    body.kind === "testimonial"
      ? !body.productId && !body.categoryId && !body.bundleId
      : body.kind === "cover"
      ? [body.productId, body.categoryId, body.bundleId].filter(Boolean).length === 1
      : Boolean(body.productId) && !body.categoryId && !body.bundleId
  );

/**
 * Issues a presigned PUT URL for a direct browser-to-B2 upload — the
 * admin's browser uploads the file bytes straight to B2, bypassing this
 * Next.js server, same reasoning as the old Vercel Blob flow (keeps
 * large PDF/rental-page uploads off the serverless function's payload
 * limits). Every constraint the old Vercel-token flow enforced
 * server-side (admin auth, product exists, path matches the declared
 * kind, content type, max size) is re-checked here before signing.
 */
export async function POST(request: NextRequest) {
  try {
    const denied = await requireAdminApi({ allowApiToken: true });
    if (denied) return denied;

    if (!isB2Configured()) {
      console.error(
        "Client upload failed: Backblaze B2 is not configured. Set B2_KEY_ID, B2_APP_KEY, " +
          "B2_ENDPOINT, and B2_BUCKET_NAME in this deployment's environment variables."
      );
      return NextResponse.json(
        { error: "File storage isn't configured for this deployment yet. Contact the site administrator." },
        { status: 503 }
      );
    }

    const parsed = requestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
    }
    const { kind, productId, categoryId, bundleId, key, contentType, fileSize } = parsed.data;

    // Testimonial photos/videos belong to no book; the key is a fresh UUID.
    if (kind === "testimonial") {
      if (!isTestimonialKey(key)) {
        return NextResponse.json({ error: "Invalid upload path." }, { status: 400 });
      }
      const isVideo = /\.(mp4|webm|mov)$/.test(key);
      const types: readonly string[] = isVideo ? TESTIMONIAL_VIDEO_TYPES : TESTIMONIAL_IMAGE_TYPES;
      if (!types.includes(contentType)) {
        return NextResponse.json({ error: "Unsupported file type." }, { status: 415 });
      }
      if (fileSize > (isVideo ? TESTIMONIAL_MAX_VIDEO_BYTES : TESTIMONIAL_MAX_IMAGE_BYTES)) {
        return NextResponse.json(
          { error: isVideo ? "Videos can be at most 50 MB. Please compress it first." : "Image is too large." },
          { status: 413 }
        );
      }
      const command = new PutObjectCommand({ Bucket: getB2Bucket(), Key: key, ContentType: contentType, ContentLength: fileSize });
      // Large videos on slow connections need longer than a cover does.
      const uploadUrl = await getSignedUrl(getB2Client(), command, { expiresIn: isVideo ? 1800 : 300 });
      return NextResponse.json({ uploadUrl, key });
    }

    const owner = categoryId
      ? await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } })
      : bundleId
        ? await prisma.bundle.findUnique({ where: { id: bundleId }, select: { id: true } })
        : await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!owner) {
      return NextResponse.json(
        { error: categoryId ? "Category not found." : bundleId ? "Bundle not found." : "Product not found." },
        { status: 404 }
      );
    }
    const ownerId = owner.id;

    const isPdf = kind === "pdf";
    const isRental = kind === "rental";
    const isCover = kind === "cover";
    const validPath = isPdf
      ? key.startsWith(`pdfs/${ownerId}/`) && key.endsWith(".pdf")
      : isCover
        ? // The cover itself or its small copy (x.thumb.webp).
          isUploadedCoverPath(key.replace(/\.thumb\.webp$/, ".webp"), ownerId)
        : isRental
          ? key.startsWith(`rentals/${ownerId}/`) && /\.(jpe?g|png|webp)$/i.test(key)
          : key.startsWith(`previews/${ownerId}/`) && /\.(jpe?g|png|webp)$/i.test(key);
    if (!validPath) {
      return NextResponse.json({ error: "Invalid upload path." }, { status: 400 });
    }

    const allowedContentTypes = isPdf
      ? ["application/pdf"]
      : isCover
        ? ["image/webp"]
        : ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedContentTypes.includes(contentType)) {
      return NextResponse.json({ error: "Unsupported file type." }, { status: 415 });
    }

    const maximumSizeInBytes = isPdf
      ? MAX_PDF_SIZE
      : isCover
        ? MAX_COVER_SIZE
        : isRental
          ? MAX_RENTAL_PAGE_SIZE
          : MAX_PREVIEW_SIZE;
    if (fileSize > maximumSizeInBytes) {
      return NextResponse.json({ error: "File is too large." }, { status: 413 });
    }

    const command = new PutObjectCommand({
      Bucket: getB2Bucket(),
      Key: key,
      ContentType: contentType,
      ContentLength: fileSize,
    });
    const uploadUrl = await getSignedUrl(getB2Client(), command, { expiresIn: 300 });

    return NextResponse.json({ uploadUrl, key });
  } catch (error) {
    console.error("Client upload setup failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? `Could not prepare upload: ${error.message}` : "Could not prepare upload." },
      { status: 500 }
    );
  }
}
