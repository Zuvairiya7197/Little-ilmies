import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdminApi } from "@/lib/auth/require-admin-api";
import { bundleFormSchema } from "@/lib/validation/admin-bundle";
import { revalidateCatalogPaths } from "@/lib/catalog-revalidation";
import { CURRENCIES } from "@/types/pricing";

/** Major to minor units. null (an emptied price box) stays null so it clears
 * the price; undefined (field not sent) leaves it unchanged. */
function toMinorUnits(value: number | null | undefined) {
  if (value === null) return null;
  return value === undefined ? undefined : Math.round(value * 100);
}

interface RouteParams {
  params: Promise<{ bundleId: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const denied = await requireAdminApi({ allowApiToken: true });
  if (denied) return denied;

  const { bundleId } = await params;
  const parsed = bundleFormSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid bundle data" }, { status: 400 });
  }

  const existingWithSlug = await prisma.bundle.findUnique({ where: { slug: parsed.data.slug } });
  if (existingWithSlug && existingWithSlug.id !== bundleId) {
    return NextResponse.json({ error: "A bundle with this slug already exists" }, { status: 409 });
  }

  const products = await prisma.product.findMany({
    where: { id: { in: parsed.data.productIds }, archivedAt: null },
    select: { id: true },
  });
  if (products.length !== new Set(parsed.data.productIds).size) {
    return NextResponse.json({ error: "One or more selected products are invalid" }, { status: 422 });
  }

  await prisma.$transaction([
    prisma.bundleProduct.deleteMany({ where: { bundleId } }),
    prisma.customBundlePrice.deleteMany({ where: { bundleId } }),
    prisma.bundle.update({
      where: { id: bundleId },
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description,
        type: parsed.data.type,
        isActive: parsed.data.isActive,
        bundlePriceInr: toMinorUnits(parsed.data.bundlePriceInr),
        bundlePriceUsd: toMinorUnits(parsed.data.bundlePriceUsd),
        bundlePriceGbp: toMinorUnits(parsed.data.bundlePriceGbp),
        bundlePriceAed: toMinorUnits(parsed.data.bundlePriceAed),
        products: { create: parsed.data.productIds.map((productId) => ({ productId })) },
        customPrices:
          parsed.data.type === "CUSTOM"
            ? {
                create: parsed.data.sizePrices.flatMap((size) =>
                  Object.keys(CURRENCIES).map((currencyCode) => ({
                    quantity: size.quantity,
                    currencyCode,
                    price: toMinorUnits(size.prices[currencyCode]) ?? 0,
                    compareAtPrice: toMinorUnits(size.compareAtPrices[currencyCode]),
                    enabled: size.enabled,
                  }))
                ),
              }
            : undefined,
      },
    }),
  ]);

  revalidateCatalogPaths();
  return NextResponse.json({ id: bundleId });
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { bundleId } = await params;
  await prisma.bundle.delete({ where: { id: bundleId } });
  revalidateCatalogPaths();
  return NextResponse.json({ status: "deleted" });
}
