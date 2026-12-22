import type { Prisma, TestimonialSource } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { testimonialAssetUrl } from "@/lib/testimonials/asset-url";
import { testimonialThumbKey } from "@/lib/testimonials/assets";
import type { TestimonialItem, TestimonialKind, TestimonialSummary } from "@/types/testimonial";

const kindBySource: Record<TestimonialSource, TestimonialKind> = {
  AMAZON: "amazon",
  GIFTED: "gifted",
  WHATSAPP: "whatsapp",
  CUSTOMER: "customer",
};

const productSelect = { select: { title: true, slug: true, status: true, archivedAt: true } } as const;

type TestimonialRow = Prisma.TestimonialGetPayload<{ include: { product: typeof productSelect } }>;
type ReviewRow = Prisma.ReviewGetPayload<{ include: { product: typeof productSelect } }>;

function visibleProduct(product: TestimonialRow["product"]) {
  return product && product.status === "PUBLISHED" && !product.archivedAt
    ? { title: product.title, slug: product.slug }
    : null;
}

function fromTestimonial(row: TestimonialRow): TestimonialItem {
  return {
    id: `t-${row.id}`,
    kind: kindBySource[row.source],
    authorName: row.authorName,
    authorDetail: row.authorDetail,
    rating: row.rating,
    title: row.title,
    body: row.body,
    date: row.givenAt.toISOString(),
    sourceUrl: row.sourceUrl,
    product: visibleProduct(row.product),
    images: row.imagePaths.map((key) => {
      const thumb = testimonialThumbKey(key);
      return { src: testimonialAssetUrl(key), thumb: thumb ? testimonialAssetUrl(thumb) : null };
    }),
    video: row.videoPath
      ? {
          src: testimonialAssetUrl(row.videoPath),
          poster: row.videoPosterPath ? testimonialAssetUrl(row.videoPosterPath) : null,
        }
      : null,
    youtubeId: row.youtubeId,
  };
}

function fromReview(row: ReviewRow): TestimonialItem {
  return {
    id: `r-${row.id}`,
    kind: row.source === "GIFTED" ? "gifted-review" : "buyer",
    authorName: row.authorName,
    authorDetail: null,
    rating: row.rating,
    title: row.title,
    body: row.body,
    date: (row.approvedAt ?? row.createdAt).toISOString(),
    sourceUrl: null,
    product: visibleProduct(row.product),
    images: [],
    video: null,
    youtubeId: null,
  };
}

/** Video first (most convincing), then the admin's order, then newest. */
function sortItems(items: { item: TestimonialItem; sortOrder: number }[]) {
  return items
    .sort(
      (a, b) =>
        Number(Boolean(b.item.video || b.item.youtubeId)) - Number(Boolean(a.item.video || a.item.youtubeId)) ||
        a.sortOrder - b.sortOrder ||
        b.item.date.localeCompare(a.item.date)
    )
    .map(({ item }) => item);
}

function summarize(items: TestimonialItem[]): TestimonialSummary {
  const rated = items.filter((item) => item.rating !== null);
  const counts: TestimonialSummary["counts"] = {};
  for (const item of items) {
    const key = item.kind === "gifted-review" ? "gifted" : item.kind;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return {
    averageRating: rated.length ? Math.round((rated.reduce((sum, i) => sum + (i.rating ?? 0), 0) / rated.length) * 10) / 10 : null,
    ratedCount: rated.length,
    total: items.length,
    counts,
  };
}

async function loadAll(featuredOnly: boolean) {
  const [testimonials, reviews] = await Promise.all([
    prisma.testimonial.findMany({
      where: { isPublished: true, ...(featuredOnly ? { featured: true } : {}) },
      include: { product: productSelect },
      take: 200,
    }),
    prisma.review.findMany({
      where: { status: "APPROVED", ...(featuredOnly ? { featured: true } : {}) },
      include: { product: productSelect },
      orderBy: { approvedAt: "desc" },
      take: 200,
    }),
  ]);
  return sortItems([
    ...testimonials.map((row) => ({ item: fromTestimonial(row), sortOrder: row.sortOrder })),
    // On-site reviews sit with testimonials of the default order.
    ...reviews.map((row) => ({ item: fromReview(row), sortOrder: 0 })),
  ]);
}

/** Homepage: the testimonials and reviews marked for it, plus a summary of
 * everything published (so the headline numbers aren't only the picks). */
export async function getHomepageTestimonials(limit = 9) {
  try {
    const [featured, all] = await Promise.all([loadAll(true), loadAll(false)]);
    return { items: featured.slice(0, limit), summary: summarize(all) };
  } catch (error) {
    // Never take the homepage down over this section.
    console.error("Loading testimonials failed", error);
    return { items: [], summary: summarize([]) };
  }
}

/** /reviews: every published testimonial and approved on-site review. */
export async function getAllTestimonials() {
  const items = await loadAll(false);
  return { items, summary: summarize(items) };
}

/** A book page: testimonials tied to the book (Amazon, WhatsApp…). Its
 * on-site reviews are already listed by ProductReviews. */
export async function getProductTestimonials(productId: string) {
  const rows = await prisma.testimonial.findMany({
    where: { productId, isPublished: true },
    include: { product: productSelect },
    take: 30,
  });
  return sortItems(rows.map((row) => ({ item: fromTestimonial(row), sortOrder: row.sortOrder })));
}
