import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/require-admin-api";
import { deleteBlobByPathname } from "@/lib/storage";
import { z } from "zod";
import { testimonialFileKeys } from "@/lib/testimonials/files";

const deleteOrphanSchema = z.object({ pathname: z.string().min(1) });

/**
 * Deletes exactly one orphaned Blob file — re-verifies here that no
 * product or category currently references the pathname before deleting,
 * rather than trusting the "orphaned" label the client is showing (which
 * could be stale if something changed since the report was generated).
 */
export async function POST(request: NextRequest) {
  try {
    const denied = await requireAdminApi();
    if (denied) return denied;

    const parsed = deleteOrphanSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const { pathname } = parsed.data;
    // A cover's small copy (x.thumb.webp) belongs to the cover x.webp.
    const thumbOwner = pathname.endsWith(".thumb.webp") ? pathname.replace(/\.thumb\.webp$/, ".webp") : null;
    const coverPaths = thumbOwner ? [pathname, thumbOwner] : [pathname];

    const [productMatch, categoryMatch] = await Promise.all([
      prisma.product.findFirst({
        where: {
          OR: [
            { privatePdfPath: pathname },
            { bwPrivatePdfPath: pathname },
            { coverImage: { in: coverPaths } },
            { previewImagePaths: { has: pathname } },
            { rentalPageImagePaths: { has: pathname } },
          ],
        },
        select: { id: true },
      }),
      prisma.category.findFirst({ where: { coverImage: { in: coverPaths } }, select: { id: true } }),
    ]);
    const testimonialMatch = pathname.startsWith("testimonials/")
      ? (
          await prisma.testimonial.findMany({ select: { imagePaths: true, videoPath: true, videoPosterPath: true } })
        ).some((testimonial) => testimonialFileKeys(testimonial).includes(pathname))
      : false;

    if (productMatch || categoryMatch || testimonialMatch) {
      return NextResponse.json(
        { error: "This file is still used by a product, category or testimonial — refusing to delete." },
        { status: 409 }
      );
    }

    await deleteBlobByPathname(pathname);
    return NextResponse.json({ status: "removed" });
  } catch (error) {
    console.error("Deleting orphaned storage file failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? `Could not delete file: ${error.message}` : "Could not delete file." },
      { status: 500 }
    );
  }
}
