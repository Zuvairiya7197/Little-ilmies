import Link from "next/link";
import { ArrowRight, Heart, ShieldCheck } from "lucide-react";
import { TestimonialsCarousel } from "@/components/store/home/testimonials-carousel";
import { TestimonialSummary } from "@/components/store/testimonials/testimonial-summary";
import type { TestimonialItem, TestimonialSummary as Summary } from "@/types/testimonial";

/** Homepage "What parents say": the testimonials and reviews picked for it.
 * One sliding row with arrows; the next card peeks in from the edge. */
export function TestimonialsSection({ items, summary }: { items: TestimonialItem[]; summary: Summary }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="testimonials-heading" className="border-y border-ink-100 bg-cream-100 py-8 xs:py-10 md:py-14">
      <div className="container-content">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-5">
          <div className="max-w-xl">
            <p className="section-eyebrow flex items-center gap-1.5">
              <Heart className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
              From our families, with love
              <Heart className="hidden h-3.5 w-3.5 shrink-0 fill-current xs:block" aria-hidden="true" />
            </p>
            <h2 id="testimonials-heading" className="mt-2 font-display text-[1.375rem] font-semibold leading-tight text-ink-700 xs:text-2xl md:text-3xl">
              What parents are saying
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-400 md:text-base">
              Honest words from Amazon reviews, verified buyers and WhatsApp messages, shared just as parents wrote them.
            </p>
          </div>
          <div className="md:w-[22rem] md:shrink-0">
            <TestimonialSummary summary={summary} />
          </div>
        </div>

        <TestimonialsCarousel items={items} />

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
