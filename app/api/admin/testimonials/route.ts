import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/require-admin-api";
import { testimonialSchema } from "@/lib/validation/testimonial";
import { testimonialData } from "@/lib/testimonials/save";
import { revalidateCatalogPaths } from "@/lib/catalog-revalidation";

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const parsed = testimonialSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid testimonial" }, { status: 400 });
  }
  if (parsed.data.productId) {
    const product = await prisma.product.findUnique({ where: { id: parsed.data.productId }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const testimonial = await prisma.testimonial.create({ data: testimonialData(parsed.data) });
  revalidateCatalogPaths();
  return NextResponse.json({ id: testimonial.id }, { status: 201 });
}
