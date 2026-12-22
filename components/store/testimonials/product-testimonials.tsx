import { TestimonialCard } from "@/components/store/testimonials/testimonial-card";
import type { TestimonialItem } from "@/types/testimonial";

/** Testimonials tied to this book from outside the site's review form
 * (Amazon, WhatsApp…). They don't count towards its on-site rating. */
export function ProductTestimonials({ items }: { items: TestimonialItem[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="product-testimonials-heading" className="mt-8 border-t border-ink-100 pt-8">
      <h3 id="product-testimonials-heading" className="font-display text-xl font-bold text-ink-700">
        What parents said elsewhere
      </h3>
      <p className="mt-1 text-xs text-ink-400">
        From Amazon and messages parents sent us. These aren&apos;t included in the rating above.
      </p>
      <ul className="mt-5 columns-1 gap-5 sm:columns-2 lg:columns-3">
        {items.map((item) => (
          <li key={item.id} className="mb-5 break-inside-avoid">
            <TestimonialCard item={item} showProduct={false} />
          </li>
        ))}
      </ul>
    </section>
  );
}
