import { StarRating } from "@/components/store/star-rating";
import { sourceInfo } from "@/components/store/testimonials/testimonial-source";
import { cn } from "@/lib/utils/cn";
import type { TestimonialSummary as Summary } from "@/types/testimonial";

const order = [
  { key: "amazon", one: "Amazon review", many: "Amazon reviews" },
  { key: "buyer", one: "verified buyer", many: "verified buyers" },
  { key: "whatsapp", one: "WhatsApp message", many: "WhatsApp messages" },
  { key: "customer", one: "message from a parent", many: "messages from parents" },
  { key: "gifted", one: "gifted copy", many: "gifted copies" },
] as const;

/** The headline numbers: average rating and where the reviews came from. */
export function TestimonialSummary({ summary, compact = false }: { summary: Summary; compact?: boolean }) {
  if (summary.total === 0) return null;
  const sources = order.filter(({ key }) => (summary.counts[key] ?? 0) > 0);

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-3xl bg-cream-50 p-4 shadow-soft ring-1 ring-ink-100/70 xs:p-5">
      {summary.averageRating !== null && (
        <div className="flex items-center gap-3">
          <span className="font-display text-3xl font-bold leading-none text-ink-700 xs:text-4xl">{summary.averageRating.toFixed(1)}</span>
          <div>
            <StarRating rating={summary.averageRating} size="md" />
            <p className="mt-1 text-xs text-ink-400">
              Average of {summary.ratedCount} rated {summary.ratedCount === 1 ? "review" : "reviews"}
            </p>
          </div>
        </div>
      )}
      {!compact && sources.length > 0 && (
        <ul
          className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 xs:-mx-5 xs:px-5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
          aria-label="Where these reviews come from"
        >
          {sources.map(({ key, one, many }) => {
            const count = summary.counts[key] ?? 0;
            const { icon: Icon, className } = sourceInfo[key];
            return (
              <li key={key} className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold", className)}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {count} {count === 1 ? one : many}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
