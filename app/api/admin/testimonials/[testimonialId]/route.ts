import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/require-admin-api";
import { testimonialSchema, testimonialToggleSchema } from "@/lib/validation/testimonial";
import { testimonialData } from "@/lib/testimonials/save";
import { deleteDroppedTestimonialFiles } from "@/lib/testimonials/files";
import { revalidateCatalogPaths } from "@/lib/catalog-revalidation";

interface RouteParams {
  params: Promise<{ testimonialId: string }>;
}

const fileFields = { imagePaths: true, videoPath: true, videoPosterPath: true } as const;

/** Saves the whole form. */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { testimonialId } = await params;

  const parsed = testimonialSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid testimonial" }, { status: 400 });
  }
  const before = await prisma.testimonial.findUnique({ where: { id: testimonialId }, select: fileFields });
  if (!before) return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
  if (parsed.data.productId) {
    const product = await prisma.product.findUnique({ where: { id: parsed.data.productId }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const after = await prisma.testimonial.update({
    where: { id: testimonialId },
    data: testimonialData(parsed.data),
    select: fileFields,
  });
  await deleteDroppedTestimonialFiles(before, after);
  revalidateCatalogPaths();
  return NextResponse.json({ id: testimonialId });
}

/** Show/hide, or on/off the homepage, from the list. */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { testimonialId } = await params;

  const parsed = testimonialToggleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid change" }, { status: 400 });

  const updated = await prisma.testimonial.updateMany({ where: { id: testimonialId }, data: parsed.data });
  if (updated.count === 0) return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
  revalidateCatalogPaths();
  return NextResponse.json({ id: testimonialId });
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const { testimonialId } = await params;

  const deleted = await prisma.testimonial.delete({ where: { id: testimonialId }, select: fileFields }).catch(() => null);
  if (!deleted) return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
  await deleteDroppedTestimonialFiles(deleted, null);
  revalidateCatalogPaths();
  return NextResponse.json({ status: "deleted" });
}
