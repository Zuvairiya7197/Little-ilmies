/* eslint-disable @next/next/no-img-element -- small admin thumbnails from the assets Worker */
import type { Metadata } from "next";
import Link from "next/link";
import { Film, Image as ImageIcon, Pencil, Plus, Youtube } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { StarRating } from "@/components/store/star-rating";
import { SourceBadge } from "@/components/store/testimonials/testimonial-source";
import { TestimonialToggles } from "@/components/admin/testimonial-toggles";
import { testimonialAssetUrl } from "@/lib/testimonials/asset-url";
import { testimonialThumbKey } from "@/lib/testimonials/assets";
import type { TestimonialKind } from "@/types/testimonial";

export const metadata: Metadata = {
  title: "Testimonials",
  robots: { index: false },
};

const kinds: Record<string, TestimonialKind> = { AMAZON: "amazon", GIFTED: "gifted", WHATSAPP: "whatsapp", CUSTOMER: "customer" };

export default async function AdminTestimonialsPage() {
  const [testimonials, featuredReviews] = await Promise.all([
    prisma.testimonial.findMany({
      orderBy: [{ sortOrder: "asc" }, { givenAt: "desc" }],
      include: { product: { select: { title: true } } },
    }),
    prisma.review.count({ where: { status: "APPROVED", featured: true } }),
  ]);

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-ink-700 xs:text-3xl">Testimonials</h1>
        <Link href="/admin/testimonials/new" className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add testimonial
        </Link>
      </div>
      <p className="mb-6 max-w-2xl text-sm text-ink-400">
        Amazon reviews, WhatsApp screenshots, videos and messages from parents. Published ones appear on the{" "}
        <Link href="/reviews" className="font-semibold text-sage-700 hover:underline" target="_blank">
          Reviews page
        </Link>
        ; those marked &quot;On homepage&quot; also appear in the homepage&apos;s &quot;What parents are saying&quot;. Live
        buyer reviews can be added there too from{" "}
        <Link href="/admin/reviews?status=APPROVED" className="font-semibold text-sage-700 hover:underline">
          Reviews
        </Link>{" "}
        ({featuredReviews} on the homepage now).
      </p>

      <div className="card-surface overflow-hidden">
        <ul className="divide-y divide-ink-100">
          {testimonials.map((t) => {
            const firstImage = t.imagePaths[0];
            const thumb = t.videoPosterPath ?? (firstImage ? (testimonialThumbKey(firstImage) ?? firstImage) : null);
            return (
              <li key={t.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                <Link
                  href={`/admin/testimonials/${t.id}`}
                  className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream-200 text-ink-300"
                >
                  {thumb ? (
                    <img src={testimonialAssetUrl(thumb)} alt="" className="h-full w-full object-cover object-top" />
                  ) : t.youtubeId ? (
                    <img src={`https://i.ytimg.com/vi/${t.youtubeId}/default.jpg`} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-display text-2xl font-bold">“</span>
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SourceBadge kind={kinds[t.source]} />
                    {t.rating && <StarRating rating={t.rating} />}
                    {(t.videoPath || t.youtubeId) && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-ink-400">
                        {t.youtubeId ? <Youtube className="h-3.5 w-3.5" aria-hidden="true" /> : <Film className="h-3.5 w-3.5" aria-hidden="true" />}
                        Video
                      </span>
                    )}
                    {t.imagePaths.length > 0 && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-ink-400">
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.imagePaths.length}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 font-semibold text-ink-700">
                    {t.authorName}
                    {t.authorDetail && <span className="font-normal text-ink-400"> · {t.authorDetail}</span>}
                  </p>
                  {(t.title || t.body) && <p className="mt-1 line-clamp-2 text-sm text-ink-500">{t.title ? `${t.title} — ` : ""}{t.body}</p>}
                  <p className="mt-1 text-xs text-ink-300">
                    {t.givenAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    {t.product && <> · {t.product.title}</>}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <TestimonialToggles id={t.id} isPublished={t.isPublished} featured={t.featured} />
                  <Link href={`/admin/testimonials/${t.id}`} className="flex items-center gap-1 text-xs font-semibold text-ink-400 hover:text-ink-600">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Link>
                </div>
              </li>
            );
          })}
          {testimonials.length === 0 && (
            <li className="p-8 text-center text-sm text-ink-300">
              No testimonials yet. Add your first: a WhatsApp screenshot, a video, or an Amazon review.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
