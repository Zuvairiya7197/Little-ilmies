"use client";

import { useEffect, useState } from "react";
import Image from "@/components/ui/app-image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/**
 * Preview for printable kits: the kit's pages shown flat, one at a time,
 * with arrows and thumbnails. Books use the page-flip InteractiveBook;
 * a kit (chart, sticker sheets, guide) isn't a book, so it isn't flipped.
 */
export function KitPageGallery({
  title,
  pages,
  onClose,
}: {
  title: string;
  pages: string[];
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const count = pages.length;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(count - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [count, onClose]);

  if (count === 0) return null;

  return (
    <div className="flex h-full w-full max-w-3xl flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
      <div className="flex w-full items-center justify-between text-cream-50">
        <p className="truncate font-display text-lg font-bold">{title}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="tap-target flex shrink-0 items-center justify-center rounded-full bg-cream-50/15 p-2 transition-colors hover:bg-cream-50/25"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          aria-label="Previous page"
          className="tap-target absolute left-0 z-10 flex items-center justify-center rounded-full bg-cream-50 p-2 text-ink-600 shadow-soft transition-opacity disabled:opacity-30 sm:-left-14"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>

        <div className="relative h-full w-full overflow-hidden rounded-xl bg-cream-50 shadow-lifted">
          <Image
            key={pages[index]}
            src={pages[index]}
            alt={`${title}, page ${index + 1} of ${count}`}
            fill
            unoptimized
            sizes="(max-width: 768px) 92vw, 720px"
            className="object-contain"
          />
        </div>

        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(count - 1, i + 1))}
          disabled={index === count - 1}
          aria-label="Next page"
          className="tap-target absolute right-0 z-10 flex items-center justify-center rounded-full bg-cream-50 p-2 text-ink-600 shadow-soft transition-opacity disabled:opacity-30 sm:-right-14"
        >
          <ChevronRight className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <p className="text-sm font-semibold text-cream-100" aria-live="polite">
        Page {index + 1} of {count}
      </p>

      <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
        {pages.map((page, i) => (
          <button
            key={page}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show page ${i + 1}`}
            aria-current={i === index}
            className={cn(
              "relative h-16 w-12 shrink-0 overflow-hidden rounded-md bg-cream-50 ring-2 transition-all sm:h-20 sm:w-14",
              i === index ? "ring-gold-400 ring-offset-2 ring-offset-ink-700" : "opacity-60 ring-transparent hover:opacity-100"
            )}
          >
            <Image src={page} alt="" fill unoptimized sizes="56px" className="object-cover object-top" />
          </button>
        ))}
      </div>
    </div>
  );
}
