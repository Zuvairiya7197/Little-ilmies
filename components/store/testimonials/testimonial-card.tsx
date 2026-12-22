"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, ExternalLink, Quote } from "lucide-react";
import { StarRating } from "@/components/store/star-rating";
import { SourceBadge, sourceInfo } from "@/components/store/testimonials/testimonial-source";
import {
  TestimonialMediaSlider,
  TestimonialPhotos,
  TestimonialVideo,
  TestimonialYoutube,
} from "@/components/store/testimonials/testimonial-media";
import { cn } from "@/lib/utils/cn";
import type { TestimonialItem } from "@/types/testimonial";

const avatarColors = ["bg-ink-100 text-ink-600", "bg-sage-100 text-sage-700", "bg-blossom-100 text-blossom-700", "bg-sunny-100 text-sunny-700", "bg-teal-100 text-teal-700"];

function initials(name: string) {
  const parts = name.replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "♥";
}

function colorFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return avatarColors[Math.abs(hash) % avatarColors.length];
}

export function TestimonialCard({ item, showProduct = true, className }: { item: TestimonialItem; showProduct?: boolean; className?: string }) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const label = `${item.authorName}'s ${sourceInfo[item.kind].label.toLowerCase()}`;
  const isGifted = item.kind === "gifted" || item.kind === "gifted-review";
  // A video plus photos, or several photos, share one slider at the top.
  const mediaCount = (item.video || item.youtubeId ? 1 : 0) + item.images.length;
  const slider = mediaCount > 1;

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (el && !expanded) setOverflows(el.scrollHeight > el.clientHeight + 2);
  }, [expanded, item.body]);

  return (
    <article className={cn("relative flex flex-col gap-3.5 rounded-3xl bg-cream-50 p-4 shadow-soft xs:p-5 ring-1 ring-ink-100/70", className)}>
      {slider ? (
        <TestimonialMediaSlider video={item.video} youtubeId={item.youtubeId} images={item.images} label={label} />
      ) : item.video ? (
        <TestimonialVideo src={item.video.src} poster={item.video.poster} label={label} />
      ) : item.youtubeId ? (
        <TestimonialYoutube id={item.youtubeId} label={label} />
      ) : null}

      <div className="flex items-center justify-between gap-2">
        {item.rating ? <StarRating rating={item.rating} size="md" /> : <Quote className="h-6 w-6 fill-ink-100 text-ink-100" aria-hidden="true" />}
        <SourceBadge kind={item.kind} />
      </div>

      {(item.title || item.body) && (
        <div>
          {item.title && <h3 className="font-display text-base font-bold leading-snug text-ink-700">{item.title}</h3>}
          {item.body && (
            <>
              <p
                ref={bodyRef}
                className={cn("mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-500", !expanded && "line-clamp-6")}
              >
                {item.body}
              </p>
              {(overflows || expanded) && (
                <button
                  type="button"
                  onClick={() => setExpanded((value) => !value)}
                  className="mt-1 text-sm font-semibold text-ink-400 hover:text-ink-600 hover:underline"
                  aria-expanded={expanded}
                >
                  {expanded ? "Show less" : "Read more"}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {!slider && <TestimonialPhotos images={item.images} label={label} />}

      <footer className="mt-auto flex flex-col gap-2 border-t border-ink-100 pt-3.5">
        <div className="flex items-center gap-3">
          <span
            className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold", colorFor(item.authorName))}
            aria-hidden="true"
          >
            {initials(item.authorName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink-700">{item.authorName}</p>
            <p className="truncate text-xs text-ink-400">
              {item.authorDetail && <>{item.authorDetail} · </>}
              <time dateTime={item.date}>
                {new Date(item.date).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
              </time>
            </p>
          </div>
        </div>

        {showProduct && item.product && (
          <Link
            href={`/product/${item.product.slug}`}
            className="flex items-center gap-1.5 text-xs font-semibold text-sage-700 hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.product.title}</span>
          </Link>
        )}

        {item.sourceUrl && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-ink-600 hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {sourceInfo[item.kind].verifyLabel}
          </a>
        )}

        {/* Required disclosure for reviews of free copies. */}
        {isGifted && <p className="text-[11px] leading-snug text-ink-400">Received a free copy and was asked for an honest review.</p>}
      </footer>
    </article>
  );
}
