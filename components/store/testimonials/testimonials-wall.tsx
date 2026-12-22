"use client";

import { useMemo, useState } from "react";
import { TestimonialCard } from "@/components/store/testimonials/testimonial-card";
import { cn } from "@/lib/utils/cn";
import type { TestimonialItem } from "@/types/testimonial";

const filters = [
  { id: "all", label: "All", match: () => true },
  { id: "media", label: "Videos & photos", match: (i: TestimonialItem) => Boolean(i.video || i.youtubeId || i.images.length) },
  { id: "amazon", label: "Amazon", match: (i: TestimonialItem) => i.kind === "amazon" },
  { id: "buyer", label: "Verified buyers", match: (i: TestimonialItem) => i.kind === "buyer" },
  { id: "whatsapp", label: "Messages", match: (i: TestimonialItem) => i.kind === "whatsapp" || i.kind === "customer" },
  { id: "gifted", label: "Gifted copies", match: (i: TestimonialItem) => i.kind === "gifted" || i.kind === "gifted-review" },
] as const;

/** Every testimonial, filterable by where it came from. */
export function TestimonialsWall({ items }: { items: TestimonialItem[] }) {
  const [active, setActive] = useState<(typeof filters)[number]["id"]>("all");
  const available = useMemo(() => filters.filter((f) => f.id === "all" || items.some(f.match)), [items]);
  const shown = items.filter(filters.find((f) => f.id === active)!.match);

  return (
    <div>
      {available.length > 2 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2" role="group" aria-label="Filter reviews">
          {available.map((filter) => {
            const count = items.filter(filter.match).length;
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActive(filter.id)}
                aria-pressed={active === filter.id}
                className={cn("chip shrink-0", active === filter.id && "bg-ink-500 text-cream-50 hover:text-cream-50")}
              >
                {filter.label}
                <span className={cn("text-xs", active === filter.id ? "text-cream-100" : "text-ink-300")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}
      <ul className="mt-5 columns-1 gap-5 sm:columns-2 lg:columns-3">
        {shown.map((item) => (
          <li key={item.id} className="mb-5 break-inside-avoid">
            <TestimonialCard item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}
