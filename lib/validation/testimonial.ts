import { z } from "zod";
import { TESTIMONIAL_MAX_IMAGES, isTestimonialImageKey, isTestimonialPosterKey, isTestimonialVideoKey, parseYoutubeId } from "@/lib/testimonials/assets";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => value || null);

export const testimonialSources = ["AMAZON", "GIFTED", "WHATSAPP", "CUSTOMER"] as const;

/** A testimonial as the admin form sends it. */
export const testimonialSchema = z
  .object({
    source: z.enum(testimonialSources, { message: "Choose where it came from" }),
    authorName: z.string().trim().min(2, "Enter the parent's name to show").max(40),
    authorDetail: optionalText(60),
    // 0 / null = no stars (e.g. a WhatsApp message gave none).
    rating: z.coerce
      .number()
      .int()
      .min(0)
      .max(5)
      .nullable()
      .optional()
      .transform((rating) => (rating ? rating : null)),
    title: optionalText(80),
    body: z.string().trim().max(3000).default(""),
    sourceUrl: optionalText(500).refine((url) => !url || /^https:\/\/\S+$/.test(url), "The link must start with https://"),
    productId: optionalText(40),
    imagePaths: z.array(z.string()).max(TESTIMONIAL_MAX_IMAGES, `At most ${TESTIMONIAL_MAX_IMAGES} photos`).default([]),
    videoPath: optionalText(200),
    videoPosterPath: optionalText(200),
    youtubeUrl: optionalText(200),
    givenAt: z.coerce.date().optional(),
    isPublished: z.boolean().default(true),
    featured: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(-1000).max(1000).default(0),
  })
  .superRefine((data, ctx) => {
    if (data.imagePaths.some((path) => !isTestimonialImageKey(path))) {
      ctx.addIssue({ code: "custom", path: ["imagePaths"], message: "A photo didn't upload properly. Remove it and try again." });
    }
    if (data.videoPath && !isTestimonialVideoKey(data.videoPath)) {
      ctx.addIssue({ code: "custom", path: ["videoPath"], message: "The video didn't upload properly. Remove it and try again." });
    }
    if (data.videoPosterPath && !isTestimonialPosterKey(data.videoPosterPath)) {
      ctx.addIssue({ code: "custom", path: ["videoPosterPath"], message: "Invalid video thumbnail." });
    }
    if (data.youtubeUrl && !parseYoutubeId(data.youtubeUrl)) {
      ctx.addIssue({ code: "custom", path: ["youtubeUrl"], message: "That isn't a YouTube link." });
    }
    if (data.videoPath && data.youtubeUrl) {
      ctx.addIssue({ code: "custom", path: ["youtubeUrl"], message: "Use either an uploaded video or a YouTube link, not both." });
    }
    // A screenshot or video can speak for itself; otherwise words are needed.
    const hasMedia = data.imagePaths.length > 0 || Boolean(data.videoPath) || Boolean(data.youtubeUrl);
    if (!hasMedia && data.body.length < 10) {
      ctx.addIssue({ code: "custom", path: ["body"], message: "Enter what the parent said, or add a screenshot or video." });
    }
    if (data.source === "AMAZON" && !data.rating) {
      ctx.addIssue({ code: "custom", path: ["rating"], message: "Amazon reviews have a star rating. Choose the same one." });
    }
  });

export type TestimonialInput = z.input<typeof testimonialSchema>;

/** Quick toggles from the list page. */
export const testimonialToggleSchema = z
  .object({ isPublished: z.boolean().optional(), featured: z.boolean().optional() })
  .refine((data) => data.isPublished !== undefined || data.featured !== undefined);
