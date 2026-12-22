"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TestimonialCard } from "@/components/store/testimonials/testimonial-card";
import { cn } from "@/lib/utils/cn";
import type { TestimonialItem } from "@/types/testimonial";

/** The homepage testimonials as one sliding row. The next card peeks in from
 * the edge so visitors can see there is more; arrows move one card at a time.
 * A short list that fits is centred and shows no arrows. */
export function TestimonialsCarousel({ items }: { items: TestimonialItem[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanPrev(track.scrollLeft > 4);
    setCanNext(track.scrollLeft < track.scrollWidth - track.clientWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(update);
    observer.observe(track);
    return () => observer.disconnect();
  }, [update, items.length]);

  function step(by: number) {
    const track = trackRef.current;
    const card = track?.firstElementChild as HTMLElement | null;
    if (!track || !card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: by * (card.offsetWidth + gap), behavior: "smooth" });
  }

  const arrows = (canPrev || canNext) && (
    <div className="flex gap-2">
      {[-1, 1].map((by) => {
        const enabled = by < 0 ? canPrev : canNext;
        return (
          <button
            key={by}
            type="button"
            onClick={() => step(by)}
            disabled={!enabled}
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full bg-cream-50 text-ink-600 shadow-soft ring-1 ring-ink-100 transition",
              enabled ? "hover:bg-ink-500 hover:text-cream-50" : "cursor-default opacity-40"
            )}
            aria-label={by < 0 ? "Previous reviews" : "Next reviews"}
          >
            {by < 0 ? <ChevronLeft className="h-5 w-5" aria-hidden="true" /> : <ChevronRight className="h-5 w-5" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="mt-6 md:mt-8">
      {arrows && <div className="mb-3 flex justify-end">{arrows}</div>}
      <ul
        ref={trackRef}
        onScroll={update}
        aria-label="Reviews from parents"
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 items-start gap-4 overflow-x-auto px-4 pb-3 xs:-mx-5 xs:scroll-px-5 xs:px-5 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:scroll-px-0 md:gap-5 md:px-0 [&>li:first-child]:ms-auto [&>li:last-child]:me-auto"
      >
        {items.map((item) => (
          <li
            key={item.id}
            className="w-[85%] max-w-sm shrink-0 snap-start xs:w-[80%] md:w-[calc((100%-1.25rem)/2.25)] md:max-w-none lg:w-[calc((100%-2.5rem)/3.2)]"
          >
            <TestimonialCard item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}
