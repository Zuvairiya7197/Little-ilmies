"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TestimonialCard } from "@/components/store/testimonials/testimonial-card";
import { cn } from "@/lib/utils/cn";
import type { TestimonialItem } from "@/types/testimonial";

/** The homepage testimonials as one sliding row. The next card peeks in from
 * the edge so visitors can see there is more. Phones swipe and get dots under
 * the row, and the row grows or shrinks to the card in view; tablets and
 * computers get arrows. A short list that fits is centred with no controls. */
export function TestimonialsCarousel({ items }: { items: TestimonialItem[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [active, setActive] = useState(0);
  // Phones show one card at a time, so the row takes the height of that card
  // instead of the tallest one (which would leave a gap under short cards).
  const [height, setHeight] = useState<number | null>(null);

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    setCanPrev(track.scrollLeft > 4);
    setCanNext(track.scrollLeft < max - 4);
    const cards = Array.from(track.children) as HTMLElement[];
    let best = cards.length - 1;
    if (track.scrollLeft < max - 4) {
      const start = cards[0]?.offsetLeft ?? 0;
      best = 0;
      cards.forEach((card, i) => {
        if (Math.abs(card.offsetLeft - start - track.scrollLeft) < Math.abs(cards[best].offsetLeft - start - track.scrollLeft)) best = i;
      });
    }
    setActive(best);
    const card = cards[best]?.firstElementChild as HTMLElement | undefined;
    const style = getComputedStyle(track);
    setHeight(
      window.matchMedia("(max-width: 767px)").matches && card
        ? card.offsetHeight + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
        : null
    );
  }, []);

  useEffect(() => {
    update();
    const track = trackRef.current;
    if (!track) return;
    // Also watch each card, so "Read more" resizes the row.
    const observer = new ResizeObserver(update);
    observer.observe(track);
    Array.from(track.children).forEach((card) => observer.observe(card.firstElementChild ?? card));
    return () => observer.disconnect();
  }, [update, items.length]);

  function step(by: number) {
    const track = trackRef.current;
    const card = track?.firstElementChild as HTMLElement | null;
    if (!track || !card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: by * (card.offsetWidth + gap), behavior: "smooth" });
  }

  function goTo(index: number) {
    const track = trackRef.current;
    const cards = track ? (Array.from(track.children) as HTMLElement[]) : [];
    if (!track || !cards[index]) return;
    track.scrollTo({ left: cards[index].offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
  }

  const scrollable = canPrev || canNext;

  return (
    <div className="mt-5 md:mt-8">
      {scrollable && (
        <div className="mb-3 hidden justify-end gap-2 md:flex">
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
      )}
      <ul
        ref={trackRef}
        onScroll={update}
        aria-label="Reviews from parents"
        style={height ? { height } : undefined}
        className="no-scrollbar -mx-4 flex items-start snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 pb-3 pt-1 transition-[height] duration-300 xs:-mx-5 xs:scroll-px-5 xs:gap-4 xs:px-5 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:scroll-px-0 md:gap-5 md:px-0 [&>li:first-child]:ms-auto [&>li:last-child]:me-auto"
      >
        {items.map((item) => (
          <li
            key={item.id}
            className="w-[86%] max-w-sm shrink-0 snap-start xs:w-[84%] sm:w-[70%] md:w-[calc((100%-1.25rem)/2.25)] md:max-w-none lg:w-[calc((100%-2.5rem)/3.2)]"
          >
            <TestimonialCard item={item} />
          </li>
        ))}
      </ul>
      {scrollable && (
        <div className="mt-2 flex items-center justify-center gap-1.5 md:hidden">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(i)}
              className="flex h-6 items-center px-0.5"
              aria-label={`Show review ${i + 1} of ${items.length}`}
              aria-current={i === active}
            >
              <span className={cn("block h-1.5 rounded-full transition-all", i === active ? "w-5 bg-ink-500" : "w-1.5 bg-ink-200")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
