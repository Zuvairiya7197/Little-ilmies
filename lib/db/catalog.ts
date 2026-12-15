import { prisma } from "@/lib/db/prisma";
import type {
  BundleSummary,
  Category,
  Language,
  ProductDetail,
  ProductFormat,
  ProductSummary,
} from "@/types/catalog";
import { CURRENCIES, FALLBACK_CURRENCY, type CurrencyCode, type RegionalPrice } from "@/types/pricing";
import { Prisma } from "@prisma/client";
import { defaultExtra, detailExtras } from "@/data/product-details";
import { bundleCoverUrl, categoryCoverUrl, productCoverUrl, productPreviewUrls } from "@/lib/catalog-assets";
import { calculateCustomBundlePrice } from "@/lib/pricing/automatic-pricing";
import { getPricingSettings, type PricingSettings } from "@/lib/settings/pricing-settings";
import { getStorefrontSettings, type StorefrontSettings } from "@/lib/settings/storefront-settings";
import { buildProductVariants, pricesForFormat, primaryPdfFormat, toRegionalPrices } from "@/lib/product-formats";
import { getApprovedReviews } from "@/lib/reviews/queries";

type CatalogSettings = PricingSettings & StorefrontSettings;

async function getCatalogSettings(): Promise<CatalogSettings> {
  const [pricing, storefront] = await Promise.all([getPricingSettings(), getStorefrontSettings()]);
  return { ...pricing, ...storefront };
}

const productWithRelations = Prisma.validator<Prisma.ProductDefaultArgs>()({
  include: { prices: true, categories: { include: { category: true } } },
});

type ProductWithRelations = Prisma.ProductGetPayload<typeof productWithRelations>;

function toProductSummary(
  product: ProductWithRelations,
  settings: CatalogSettings
): ProductSummary {
  const primaryCategory = product.categories[0]?.category;
  const categories = product.categories.map(({ category }) => ({
    slug: category.slug,
    name: category.name,
  }));
  const extra = detailExtras[product.slug] ?? defaultExtra(product.title);

  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    author: product.author ?? undefined,
    sku: product.sku ?? undefined,
    shortDescription: product.shortDescription,
    coverImage: productCoverUrl(product.id, product.coverImage),
    // The "from" price for cards, sorting and bundles: the primary PDF
    // format's prices (colour, else black & white).
    prices: toRegionalPrices(
      pricesForFormat(product, primaryPdfFormat(product) ?? "COLOUR_PDF"),
      settings.bookSaleDiscountPercentage
    ),
    variants: buildProductVariants(product, settings.bookSaleDiscountPercentage),
    showHardcoverComingSoon: settings.hardcoverComingSoonEnabled && product.hardcoverComingSoon,
    category: primaryCategory
      ? { slug: primaryCategory.slug, name: primaryCategory.name }
      : { slug: product.slug, name: product.title },
    categories,
    categorySlugs: categories.map((category) => category.slug),
    ageFrom: product.ageFrom,
    ageTo: product.ageTo,
    ageOpenEnded: product.ageOpenEnded,
    pageCount: product.pageCount,
    language: product.language as Language,
    format: product.format as ProductFormat,
    rating: product.rating,
    reviewCount: product.reviewCount,
    isBestseller: product.isBestseller,
    isNewArrival: product.isNewArrival,
    isFeatured: product.isFeatured,
    displayOrder: product.displayOrder ?? undefined,
    hasFreePreview: product.hasFreePreview,
    rentAndReadEnabled: product.rentAndReadEnabled,
    hasRentalPages: product.rentalPageImagePaths.length > 0,
    previewImages:
      product.previewImagePaths.length > 0
        ? productPreviewUrls(product.id, product.previewImagePaths)
        : extra.previewImages,
    tags: product.tags,
    learningGoals: product.learningGoals,
    usageLicense: product.usageLicense,
    licenseInfo: product.licenseInfo ?? undefined,
    baseCurrency: product.baseCurrency as CurrencyCode,
    productVersion: product.productVersion ?? undefined,
    seoTitle: product.seoTitle ?? undefined,
    seoDescription: product.seoDescription ?? undefined,
    seoKeywords: product.seoKeywords,
    downloadCount: product.downloadCount,
    publishedAt: (product.publishedAt ?? product.createdAt).toISOString(),
  };
}

export async function getRentAndReadProducts(limit?: number): Promise<ProductSummary[]> {
  const settings = await getCatalogSettings();
  const products = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      archivedAt: null,
      rentAndReadEnabled: true,
      rentalPageImagePaths: { isEmpty: false },
    },
    orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
    take: limit,
    ...productWithRelations,
  });

  return products.map((product) => toProductSummary(product, settings));
}

export async function getPublishedProducts(): Promise<ProductSummary[]> {
  const settings = await getCatalogSettings();
  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED", archivedAt: null },
    orderBy: { publishedAt: "desc" },
    ...productWithRelations,
  });
  return products.map((product) => toProductSummary(product, settings));
}

export async function getPublishedProductBySlug(slug: string): Promise<ProductSummary | null> {
  const settings = await getCatalogSettings();
  const product = await prisma.product.findFirst({
    where: { slug, status: "PUBLISHED", archivedAt: null },
    ...productWithRelations,
  });
  return product ? toProductSummary(product, settings) : null;
}

export async function getRelatedProducts(
  product: Pick<ProductSummary, "id" | "category" | "categorySlugs">,
  limit = 4
): Promise<ProductSummary[]> {
  const settings = await getCatalogSettings();
  const categorySlugs = product.categorySlugs?.length ? product.categorySlugs : [product.category.slug];
  const products = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      archivedAt: null,
      id: { not: product.id },
      categories: { some: { category: { slug: { in: categorySlugs } } } },
    },
    take: limit,
    orderBy: { publishedAt: "desc" },
    ...productWithRelations,
  });
  return products.map((p) => toProductSummary(p, settings));
}

export async function getPublishedProductDetailBySlug(slug: string): Promise<ProductDetail | null> {
  const settings = await getCatalogSettings();
  const product = await prisma.product.findFirst({
    where: { slug, status: "PUBLISHED", archivedAt: null },
    ...productWithRelations,
  });
  if (!product) return null;

  const summary = toProductSummary(product, settings);
  const extra = detailExtras[slug] ?? defaultExtra(product.title);
  const [related, reviews] = await Promise.all([getRelatedProducts(summary, 4), getApprovedReviews(product.id)]);

  return {
    ...summary,
    description: product.description ?? extra.description,
    whatsInside: product.whatsIncluded.length > 0 ? product.whatsIncluded : extra.whatsInside,
    learningBenefits: product.learningObjectives.length > 0 ? product.learningObjectives : extra.learningBenefits,
    bestFor: product.suitableFor.length > 0 ? product.suitableFor : extra.bestFor,
    previewImages: summary.previewImages ?? extra.previewImages,
    reviews,
    relatedSlugs: related.map((p) => p.slug),
  };
}

export async function getRelatedProductsBySlug(slug: string, limit = 4): Promise<ProductSummary[]> {
  const settings = await getCatalogSettings();
  const product = await prisma.product.findFirst({
    where: { slug, status: "PUBLISHED", archivedAt: null },
    ...productWithRelations,
  });
  if (!product) return [];
  return getRelatedProducts(toProductSummary(product, settings), limit);
}

export async function getAllPublishedProductSlugs(): Promise<string[]> {
  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED", archivedAt: null },
    select: { slug: true },
  });
  return products.map((p) => p.slug);
}

/**
 * The one product an admin has flagged to feature in the homepage
 * "See before you buy" flip-through showcase. Only real, uploaded preview
 * page images are used — never the static placeholder fallback from
 * data/product-details.ts, since showing a stand-in book as "the sample"
 * would misrepresent which book you can actually flip through.
 */
export async function getHomepageSampleProduct(): Promise<{
  slug: string;
  title: string;
  coverImage: string;
  pageCount: number;
  previewImages: string[];
} | null> {
  const product = await prisma.product.findFirst({
    where: { status: "PUBLISHED", archivedAt: null, isHomepageSample: true },
    select: { id: true, slug: true, title: true, coverImage: true, pageCount: true, previewImagePaths: true },
  });

  if (!product || product.previewImagePaths.length === 0) return null;

  return {
    slug: product.slug,
    title: product.title,
    coverImage: productCoverUrl(product.id, product.coverImage),
    pageCount: product.pageCount,
    previewImages: productPreviewUrls(product.id, product.previewImagePaths),
  };
}

/**
 * A fixed bundle's price in every store currency (INR, USD, GBP, AED). The
 * price set in the admin wins; an empty one is worked out from the bundle's
 * books in that currency minus the bundle discount, so shoppers see their
 * own currency rather than falling back to USD. A currency is skipped only
 * when a book in the bundle has no price in it.
 */
function fixedBundlePrices(
  bundle: { bundlePriceInr: number | null; bundlePriceUsd: number | null; bundlePriceGbp: number | null; bundlePriceAed: number | null },
  products: ProductSummary[],
  discountPercentage: number
): RegionalPrice[] {
  const setPrices: Record<CurrencyCode, number | null> = {
    INR: bundle.bundlePriceInr,
    USD: bundle.bundlePriceUsd,
    GBP: bundle.bundlePriceGbp,
    AED: bundle.bundlePriceAed,
  };

  return (Object.keys(CURRENCIES) as CurrencyCode[]).flatMap((currencyCode) => {
    let regularPrice = setPrices[currencyCode];
    if (regularPrice == null) {
      const bookPrices = products.map(
        (product) => product.prices.find((p) => p.currencyCode === currencyCode && p.isActive !== false)?.regularPrice
      );
      if (products.length === 0 || bookPrices.some((price) => price == null)) return [];
      regularPrice = calculateCustomBundlePrice(bookPrices as number[], discountPercentage, currencyCode).salePrice;
    }
    return [{ currencyCode, regularPrice, isDefault: currencyCode === FALLBACK_CURRENCY, isActive: true }];
  });
}

export async function getActiveBundles(): Promise<BundleSummary[]> {
  const settings = await getCatalogSettings();
  const bundles = await prisma.bundle.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    include: { products: { include: { product: productWithRelations } }, customPrices: true },
  });

  return bundles.map((bundle) => {
    const products = bundle.products
      .filter((bp) => !bp.product.archivedAt)
      .map((bp) => toProductSummary(bp.product, settings));
    const customPrices = bundle.customPrices.map((price) => {
      const currencyCode = price.currencyCode as CurrencyCode;
      const regularPrices = products.flatMap((product) => {
        const productPrice = product.prices.find((p) => p.currencyCode === currencyCode && p.isActive !== false);
        return productPrice ? [productPrice.regularPrice] : [];
      });
      const sizedPrices = regularPrices.slice(0, price.quantity);
      const computed =
        sizedPrices.length === price.quantity
          ? calculateCustomBundlePrice(sizedPrices, settings.customBundleDiscountPercentage, currencyCode)
          : { salePrice: price.price, regularPrice: price.compareAtPrice ?? price.price };

      return {
        quantity: price.quantity,
        currencyCode,
        price: computed.salePrice,
        compareAtPrice: computed.regularPrice,
        enabled: price.enabled,
      };
    });
    const prices =
      bundle.type === "CUSTOM"
        ? Object.values(
            customPrices
              .filter((price) => price.enabled)
              .reduce<Record<string, { currencyCode: CurrencyCode; regularPrice: number; isDefault?: boolean; isActive: boolean }>>(
                (acc, price) => {
                  const current = acc[price.currencyCode];
                  if (!current || price.price < current.regularPrice) {
                    acc[price.currencyCode] = {
                      currencyCode: price.currencyCode,
                      regularPrice: price.price,
                      isDefault: price.currencyCode === "USD",
                      isActive: true,
                    };
                  }
                  return acc;
                },
                {}
              )
          )
        : fixedBundlePrices(bundle, products, settings.customBundleDiscountPercentage);

    return {
      id: bundle.id,
      slug: bundle.slug,
      name: bundle.name,
      description: bundle.description ?? undefined,
      coverImage: bundle.coverImage ? bundleCoverUrl(bundle.id, bundle.coverImage) : undefined,
      type: bundle.type,
      products,
      prices,
      customPrices,
      customBundleDiscountPercentage: settings.customBundleDiscountPercentage,
    };
  });
}

export async function getActiveCustomBundleBySlug(slug: string): Promise<BundleSummary | null> {
  const bundles = await getActiveBundles();
  return bundles.find((bundle) => bundle.slug === slug && bundle.type === "CUSTOM") ?? null;
}

export async function getAllCategories(): Promise<Category[]> {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description ?? undefined,
    coverImage: c.coverImage
      ? categoryCoverUrl(c.id, c.coverImage)
      : "/images/categories/placeholder.svg",
    bookCount: c._count.products,
    isFeaturedOnHomepage: c.isFeaturedOnHomepage,
    displayOrder: c.displayOrder,
    iconKey: c.iconKey,
    accentColor: c.accentColor,
    parentId: c.parentId,
  }));
}

/**
 * All categories nested into their parent/child hierarchy — top-level
 * (parentId === null) categories each carrying their `children` array.
 * Powers the "Books" mega menu / mobile menu / filter panel sections
 * (lib/store-navigation.ts) and the /shop/[category] parent-group
 * aggregation, replacing the old static data/category-groups.ts approach.
 */
export async function getCategoryHierarchy(): Promise<Category[]> {
  const categories = await getAllCategories();
  const bySlugId = new Map(categories.map((c) => [c.id, { ...c, children: [] as Category[] }]));
  const roots: Category[] = [];

  for (const category of bySlugId.values()) {
    if (category.parentId && bySlugId.has(category.parentId)) {
      bySlugId.get(category.parentId)!.children!.push(category);
    } else {
      roots.push(category);
    }
  }

  return roots;
}

/**
 * Categories flagged for the homepage "Featured Collections" section,
 * ordered for display. Powers components/store/home/featured-collections.tsx —
 * see lib/category-display.tsx for how iconKey/accentColor are resolved to
 * actual icons/Tailwind classes.
 */
export async function getFeaturedCategories(): Promise<Category[]> {
  const categories = await prisma.category.findMany({
    where: { isFeaturedOnHomepage: true },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description ?? undefined,
    coverImage: c.coverImage
      ? categoryCoverUrl(c.id, c.coverImage)
      : "/images/categories/placeholder.svg",
    bookCount: c._count.products,
    isFeaturedOnHomepage: c.isFeaturedOnHomepage,
    displayOrder: c.displayOrder,
    iconKey: c.iconKey,
    accentColor: c.accentColor,
    parentId: c.parentId,
  }));
}
