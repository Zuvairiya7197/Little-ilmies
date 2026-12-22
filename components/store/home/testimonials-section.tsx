import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { TestimonialCard } from "@/components/store/testimonials/testimonial-card";
import { TestimonialSummary } from "@/components/store/testimonials/testimonial-summary";
import type { TestimonialItem, TestimonialSummary as Summary } from "@/types/testimonial";

/** Homepage "What parents say": the testimonials and reviews picked for it.
 * Swipeable on phones, a masonry wall from tablets up. */
export function TestimonialsSection({ items, summary }: { items: TestimonialItem[]; summary: Summary }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="testimonials-heading" className="border-y border-ink-100 bg-cream-100 py-10 md:py-14">
      <div className="container-content">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="section-eyebrow">Real families, real words</p>
            <h2 id="testimonials-heading" className="mt-2 font-display text-2xl font-semibold text-ink-700 md:text-3xl">
              What parents are saying
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-400 md:text-base">
              Reviews from Amazon, our own verified buyers, and messages parents sent us, shared just as they wrote them.
            </p>
          </div>
          <div className="md:w-[22rem] md:shrink-0">
            <TestimonialSummary summary={summary} />
          </div>
        </div>

        <ul className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 xs:scroll-px-5 sm:scroll-px-6 md:scroll-px-0 items-start gap-4 overflow-x-auto px-4 pb-2 xs:-mx-5 xs:px-5 sm:-mx-6 sm:px-6 md:mx-0 md:mt-8 md:block md:columns-2 md:gap-5 md:overflow-visible md:px-0 lg:columns-3">
          {items.map((item) => (
            <li key={item.id} className="w-[85%] max-w-sm shrink-0 snap-start xs:w-[80%] md:mb-5 md:w-auto md:max-w-none md:break-inside-avoid">
              <TestimonialCard item={item} />
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col items-center gap-3 text-center md:mt-4">
          <Link href="/reviews" className="btn-secondary">
            Read all {summary.total} {summary.total === 1 ? "review" : "reviews"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="flex max-w-lg items-start gap-1.5 text-xs leading-relaxed text-ink-400">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage-600" aria-hidden="true" />
            We never edit what parents say. Amazon reviews link to the original, and gifted copies are always marked.
          </p>
        </div>
      </div>
    </section>
  );
}
