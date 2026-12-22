/** Where a testimonial shown on the storefront came from. "buyer" and
 * "gifted-review" are on-site reviews; the rest are admin-added testimonials. */
export type TestimonialKind = "buyer" | "gifted-review" | "amazon" | "gifted" | "whatsapp" | "customer";

export interface TestimonialImage {
  src: string;
  /** Small copy for the card; falls back to src if it fails to load. */
  thumb: string | null;
}

export interface TestimonialItem {
  id: string;
  kind: TestimonialKind;
  authorName: string;
  authorDetail: string | null;
  /** Null when the parent gave no star rating. */
  rating: number | null;
  title: string | null;
  body: string;
  /** ISO date the parent wrote it. */
  date: string;
  /** The original review/post, so visitors can check it. */
  sourceUrl: string | null;
  product: { title: string; slug: string } | null;
  images: TestimonialImage[];
  video: { src: string; poster: string | null } | null;
  youtubeId: string | null;
}

export interface TestimonialSummary {
  /** Average of every rated item, or null if none are rated. */
  averageRating: number | null;
  ratedCount: number;
  total: number;
  counts: Partial<Record<"buyer" | "amazon" | "gifted" | "whatsapp" | "customer", number>>;
}
