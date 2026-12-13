"use client";

import { useState } from "react";
import { Book3D } from "@/components/ui/book-3d";
import Image from "@/components/ui/app-image";
import { BookOpen, Clock } from "lucide-react";
import { BookPreviewModal } from "@/components/book-preview/book-preview-modal";
import { cn } from "@/lib/utils/cn";

export function BookPreviewCard({
  title,
  coverImage,
  previewImages,
  productSlug,
  pageCount,
  hasFreePreview,
  showCover = true,
  isKit = false,
}: {
  title: string;
  coverImage: string;
  previewImages: string[];
  productSlug: string;
  pageCount: number;
  hasFreePreview: boolean;
  showCover?: boolean;
  /** Printable kits: "See All Pages" instead of book wording. */
  isKit?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const previewAvailable = hasFreePreview && previewImages.length > 0;
  const previewLabel = isKit ? "See All Pages" : "Flip Through Sample Pages";

  return (
    <div id="preview">
      {showCover && (
      <div className="group relative mx-auto hidden w-full max-w-xl md:block">
        <div className="relative h-[clamp(25rem,38vw,34rem)] overflow-hidden">
          {isKit ? (
            // Kits are flat product photos, not books: show the photo whole.
            <Image
              src={coverImage}
              alt={`${title} printable kit`}
              fill
              sizes="(max-width: 1024px) 46vw, 560px"
              priority
              className="object-contain"
            />
          ) : (
            <Book3D
              src={coverImage}
              alt={`${title} book cover`}
              sizes="(max-width: 1024px) 46vw, 560px"
              maxWidth={72}
              maxHeight={86}
              priority
            />
          )}
        </div>

        {previewAvailable ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="tap-target mx-auto mt-4 flex items-center justify-center gap-2 rounded-full bg-cream-50 px-5 py-2.5 text-sm font-semibold text-ink-600 shadow-clay transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lifted"
          >
            <BookOpen className="h-4 w-4 text-ink-500" aria-hidden="true" />
            {previewLabel}
          </button>
        ) : (
          <span className="tap-target mx-auto mt-4 flex items-center justify-center gap-2 rounded-full bg-cream-100 px-5 py-2.5 text-sm font-semibold text-ink-300">
            <Clock className="h-4 w-4" aria-hidden="true" />
            Sample Pages Coming Soon
          </span>
        )}
      </div>
      )}

      {previewAvailable && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "tap-target mx-auto mt-4 flex items-center justify-center gap-2 rounded-full bg-cream-50 px-5 py-2.5 text-sm font-semibold text-ink-600 shadow-clay-sm",
            showCover && "md:hidden"
          )}
        >
          <BookOpen className="h-4 w-4 text-ink-500" aria-hidden="true" />
          {previewLabel}
        </button>
      )}

      {previewAvailable && (
        <BookPreviewModal
          open={open}
          onClose={() => setOpen(false)}
          title={title}
          coverImage={coverImage}
          previewImages={previewImages}
          productSlug={productSlug}
          pageCount={pageCount}
          isKit={isKit}
        />
      )}
    </div>
  );
}
