"use client";

import { useEffect, useRef, useState } from "react";
import Image from "@/components/ui/app-image";
import { cn } from "@/lib/utils/cn";

/** Flat book fronts are A-size (1 : √2). Older covers are 2:3 pictures that
 * already show a 3D book, so those are drawn as they are. */
const FLAT_COVER_RATIO = 0.707;
const FLAT_TOLERANCE = 0.02;

/**
 * A book cover drawn as a standing 3D book: the cover face with a spine
 * crease and gloss, page edges for thickness and a soft floor shadow. Pure
 * CSS (no WebGL), so it costs nothing extra to load.
 *
 * Fills its parent (which must have a size) and centres the book in it,
 * no wider than `maxWidth` and no taller than `maxHeight` (percent of the
 * parent). Turns toward the viewer when it, or a parent with the `group`
 * class, is hovered.
 */
export function Book3D({
  src,
  alt,
  sizes,
  priority = false,
  maxWidth = 76,
  maxHeight = 84,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  maxWidth?: number;
  maxHeight?: number;
  className?: string;
}) {
  const [ratio, setRatio] = useState<number | null>(null);
  const coverRef = useRef<HTMLDivElement | null>(null);

  function measure(img: HTMLImageElement | null) {
    if (img?.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight);
  }
  // An image that finished loading before hydration never fires onLoad.
  useEffect(() => {
    const img = coverRef.current?.querySelector("img");
    if (img?.complete) measure(img);
  }, [src]);

  const isFlat = ratio == null || Math.abs(ratio - FLAT_COVER_RATIO) <= FLAT_TOLERANCE;
  const shownRatio = ratio ?? FLAT_COVER_RATIO;

  if (!isFlat) {
    return (
      <div className={cn("absolute inset-0", className)}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-contain object-center"
          style={{ padding: `${(100 - maxHeight) / 2}% ${(100 - maxWidth) / 2}%` }}
        />
      </div>
    );
  }

  return (
    <div className={cn("book3d-stage absolute inset-0 flex items-center justify-center", className)}>
      <div
        className={cn("book3d", ratio == null && "book3d--loading")}
        style={{
          aspectRatio: String(shownRatio),
          width: `min(${maxWidth}cqw, ${maxHeight * shownRatio}cqh)`,
        }}
      >
        <span className="book3d__shadow" aria-hidden="true" />
        <div className="book3d__body">
          <span className="book3d__pages" aria-hidden="true" />
          <div ref={coverRef} className="book3d__cover">
            <Image
              src={src}
              alt={alt}
              fill
              sizes={sizes}
              priority={priority}
              className="object-cover"
              onLoad={(event) => measure(event.currentTarget)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
