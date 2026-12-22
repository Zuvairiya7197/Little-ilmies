"use client";

/* eslint-disable @next/next/no-img-element -- testimonial files are already
   compressed WebP served by the Cloudflare assets Worker; next/image would
   only spend Vercel image transformations (Hobby: 5,000/month). */

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Play, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { TestimonialImage } from "@/types/testimonial";

/** Shows the poster only; the video file starts loading when it's played,
 * so the page never downloads videos nobody watches. */
export function TestimonialVideo({ src, poster, label }: { src: string; poster: string | null; label: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-ink-700">
      {playing ? (
        <video
          src={src}
          poster={poster ?? undefined}
          controls
          autoPlay
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full bg-ink-900 object-contain"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 flex h-full w-full items-center justify-center"
          aria-label={`Play video: ${label}`}
        >
          {poster ? (
            <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <span className="absolute inset-0 bg-gradient-to-br from-ink-400 via-gold-500 to-blossom-500" aria-hidden="true" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-ink-900/60 via-transparent to-transparent" aria-hidden="true" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-cream-50/95 text-ink-500 shadow-lifted transition-transform duration-200 group-hover:scale-110">
            <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
          </span>
          <span className="absolute bottom-3 left-3 rounded-full bg-ink-900/60 px-3 py-1 text-xs font-semibold text-cream-50 backdrop-blur-sm">
            Watch video
          </span>
        </button>
      )}
    </div>
  );
}

/** YouTube's privacy-enhanced player, loaded only when the visitor taps play. */
export function TestimonialYoutube({ id, label }: { id: string; label: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink-700">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={label}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 flex h-full w-full items-center justify-center"
          aria-label={`Play video: ${label}`}
        >
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span className="absolute inset-0 bg-ink-900/20" aria-hidden="true" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-cream-50/95 text-ink-500 shadow-lifted transition-transform duration-200 group-hover:scale-110">
            <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}

function Thumb({ image, className }: { image: TestimonialImage; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={image.thumb && !failed ? image.thumb : image.src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/** Photos and screenshots. One image is shown large (a WhatsApp screenshot
 * should be readable at a glance); several make a grid. Tapping opens a
 * full-screen viewer. */
export function TestimonialPhotos({ images, label }: { images: TestimonialImage[]; label: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (images.length === 0) return null;

  return (
    <>
      {images.length === 1 ? (
        <button
          type="button"
          onClick={() => setOpen(0)}
          className="group relative block max-h-[26rem] w-full overflow-hidden rounded-2xl bg-cream-200"
          aria-label={`View photo from ${label}`}
        >
          <img src={images[0].src} alt="" loading="lazy" className="w-full object-cover object-top" />
          <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink-900/40 to-transparent" aria-hidden="true" />
          <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-cream-50/90 px-2.5 py-1 text-[11px] font-semibold text-ink-600 shadow-soft">
            <Expand className="h-3 w-3" aria-hidden="true" />
            View full
          </span>
        </button>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {images.map((image, index) => (
            <li key={image.src}>
              <button
                type="button"
                onClick={() => setOpen(index)}
                className="block aspect-square w-full overflow-hidden rounded-xl bg-cream-200 transition-opacity hover:opacity-90"
                aria-label={`View photo ${index + 1} of ${images.length} from ${label}`}
              >
                <Thumb image={image} className="h-full w-full object-cover object-top" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {open !== null && <Lightbox images={images} start={open} label={label} onClose={() => setOpen(null)} />}
    </>
  );
}

function Lightbox({
  images,
  start,
  label,
  onClose,
}: {
  images: TestimonialImage[];
  start: number;
  label: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(start);
  const closeRef = useRef<HTMLButtonElement>(null);
  const many = images.length > 1;
  const step = useCallback(
    (by: number) => setIndex((current) => (current + by + images.length) % images.length),
    [images.length]
  );

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus();
    };
  }, [onClose, step]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photos from ${label}`}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-900/90 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <img
        src={images[index].src}
        alt={`Photo ${index + 1} of ${images.length} from ${label}`}
        className="max-h-[88vh] max-w-full rounded-2xl object-contain shadow-lifted"
        onClick={(event) => event.stopPropagation()}
      />
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="tap-target absolute right-4 top-4 flex items-center justify-center rounded-full bg-cream-50/90 text-ink-600"
        aria-label="Close"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
      {many && (
        <>
          {[-1, 1].map((by) => (
            <button
              key={by}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                step(by);
              }}
              className={cn(
                "tap-target absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/90 text-ink-600",
                by < 0 ? "left-3" : "right-3"
              )}
              aria-label={by < 0 ? "Previous photo" : "Next photo"}
            >
              {by < 0 ? <ChevronLeft className="h-5 w-5" aria-hidden="true" /> : <ChevronRight className="h-5 w-5" aria-hidden="true" />}
            </button>
          ))}
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-ink-900/60 px-3 py-1 text-xs font-semibold text-cream-50">
            {index + 1} / {images.length}
          </p>
        </>
      )}
    </div>
  );
}
