import type { z } from "zod";
import type { testimonialSchema } from "@/lib/validation/testimonial";
import { parseYoutubeId } from "@/lib/testimonials/assets";

type ParsedTestimonial = z.output<typeof testimonialSchema>;

/** Validated form data → database columns. */
export function testimonialData(data: ParsedTestimonial) {
  return {
    source: data.source,
    authorName: data.authorName,
    authorDetail: data.authorDetail,
    rating: data.rating,
    title: data.title,
    body: data.body,
    sourceUrl: data.sourceUrl,
    productId: data.productId,
    imagePaths: data.imagePaths,
    videoPath: data.videoPath,
    // A poster only belongs with an uploaded video.
    videoPosterPath: data.videoPath ? data.videoPosterPath : null,
    youtubeId: data.youtubeUrl ? parseYoutubeId(data.youtubeUrl) : null,
    ...(data.givenAt ? { givenAt: data.givenAt } : {}),
    isPublished: data.isPublished,
    featured: data.featured,
    sortOrder: data.sortOrder,
  };
}
