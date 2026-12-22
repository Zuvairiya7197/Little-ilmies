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
export function TestimonialVideo({
  src,
  poster,
  label,
  active = true,
  className,
}: {
  src: string;
  poster: string | null;
  label: string;
  /** False when a slider moves away from it: the video stops. */
  active?: boolean;
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);

  return (
    <div className={cn("relative aspect-[4/5] overflow-hidden rounded-2xl bg-ink-700", className)}>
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
export function TestimonialYoutube({ id, label, active = true }: { id: string; label: string; active?: boolean }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);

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

type Slide =
  | { type: "video"; src: string; poster: string | null }
  | { type: "youtube"; id: string }
  | { type: "image"; image: TestimonialImage; index: number };

/** A card's video and photos. With more than one, they become a swipeable
 * slider, one at a time, with arrows, dots and a counter. */
export function TestimonialMediaSlider({
  video,
  youtubeId,
  images,
  label,
}: {
  video: { src: string; poster: string | null } | null;
  youtubeId: string | null;
  images: TestimonialImage[];
  label: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);

  const slides: Slide[] = [
    ...(video ? [{ type: "video" as const, src: video.src, poster: video.poster }] : []),
    ...(!video && youtubeId ? [{ type: "youtube" as const, id: youtubeId }] : []),
    ...images.map((image, index) => ({ type: "image" as const, image, index })),
  ];
  const count = slides.length;

  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const children = Array.from(track.children) as HTMLElement[];
    if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 2) {
      setActive(children.length - 1);
      return;
    }
    let best = 0;
    children.forEach((child, i) => {
      if (Math.abs(child.offsetLeft - track.scrollLeft) < Math.abs(children[best].offsetLeft - track.scrollLeft)) best = i;
    });
    setActive(best);
  }, []);

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    const child = track?.children[index] as HTMLElement | undefined;
    if (track && child) track.scrollTo({ left: child.offsetLeft, behavior: "smooth" });
  }, []);

  return (
    <div className="relative" role="group" aria-roledescription="carousel" aria-label={`Photos and video from ${label}`}>
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="no-scrollbar relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl"
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            className="relative aspect-[4/5] w-full shrink-0 snap-start overflow-hidden bg-ink-700"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
          >
            {slide.type === "video" ? (
              <TestimonialVideo src={slide.src} poster={slide.poster} label={label} active={active === i} className="h-full" />
            ) : slide.type === "youtube" ? (
              <div className="flex h-full items-center">
                <div className="w-full">
                  <TestimonialYoutube id={slide.id} label={label} active={active === i} />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(slide.index)}
                className="group absolute inset-0 block h-full w-full bg-cream-200"
                aria-label={`View photo ${slide.index + 1} of ${images.length} from ${label}`}
              >
                <Thumb image={slide.image} className="h-full w-full object-cover object-top" />
                <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink-900/40 to-transparent" aria-hidden="true" />
                <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-cream-50/90 px-2.5 py-1 text-[11px] font-semibold text-ink-600 shadow-soft">
                  <Expand className="h-3 w-3" aria-hidden="true" />
                  View full
                </span>
              </button>
            )}
          </div>
        ))}
      </div>

      <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-full bg-ink-900/60 px-2.5 py-0.5 text-[11px] font-semibold text-cream-50 backdrop-blur-sm">
        {active + 1} / {count}
      </span>

      {[-1, 1].map((by) => {
        const target = active + by;
        if (target < 0 || target >= count) return null;
        return (
          <button
            key={by}
            type="button"
            onClick={() => goTo(target)}
            className={cn(
              "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/95 text-ink-600 shadow-lifted transition-transform hover:scale-105",
              by < 0 ? "left-2" : "right-2"
            )}
            aria-label={by < 0 ? "Previous photo" : "Next photo"}
          >
            {by < 0 ? <ChevronLeft className="h-5 w-5" aria-hidden="true" /> : <ChevronRight className="h-5 w-5" aria-hidden="true" />}
          </button>
        );
      })}

      <div className="mt-2 flex justify-center gap-1.5">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => goTo(i)}
            className={cn("h-1.5 rounded-full transition-all", i === active ? "w-5 bg-ink-500" : "w-1.5 bg-ink-200 hover:bg-ink-300")}
            aria-label={`Show ${i + 1} of ${count}`}
            aria-current={i === active}
          />
        ))}
      </div>

      {open !== null && <Lightbox images={images} start={open} label={label} onClose={() => setOpen(null)} />}
    </div>
  );
}
