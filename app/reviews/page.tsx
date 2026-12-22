import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ShieldCheck } from "lucide-react";
import { getAllTestimonials } from "@/lib/testimonials/queries";
import { TestimonialSummary } from "@/components/store/testimonials/testimonial-summary";
import { TestimonialsWall } from "@/components/store/testimonials/testimonials-wall";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Parent Reviews & Testimonials",
  description:
    "Honest reviews of Little Ilmies books from Muslim parents: Amazon reviews, verified buyers, and messages families sent us, with photos and videos.",
  alternates: { canonical: "/reviews" },
};

export default async function ReviewsPage() {
  const { items, summary } = await getAllTestimonials();

  return (
    <div className="container-content py-8 xs:py-10 lg:py-14">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="section-eyebrow">Real families, real words</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink-700 md:text-4xl">What parents are saying</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-400 md:text-base">
            Every review here comes from a real family: Amazon reviews of our paperbacks, verified buyers on this site,
            and messages parents sent us on WhatsApp or by email. We share them exactly as written.
          </p>
        </div>
        <div className="md:w-[22rem] md:shrink-0">
          <TestimonialSummary summary={summary} />
        </div>
      </div>

      <div className="mt-6 flex items-start gap-2 rounded-2xl bg-sage-50 px-4 py-3 text-xs leading-relaxed text-sage-700 xs:text-sm">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          <strong>How we handle reviews:</strong> we never edit a parent&apos;s words. &quot;Verified buyer&quot; means
          they bought from this shop, Amazon reviews link to the original, and reviews of free copies are marked
          &quot;Gifted copy&quot;. Names are shared with permission, and phone numbers are hidden in screenshots.
        </p>
      </div>

      <div className="mt-8">
        {items.length > 0 ? (
          <TestimonialsWall items={items} />
        ) : (
          <div className="rounded-3xl border border-dashed border-ink-200 p-10 text-center">
            <p className="text-ink-500">Reviews are on their way, in shaa Allah.</p>
            <Link href="/shop" className="btn-primary mt-5">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Browse the books
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
