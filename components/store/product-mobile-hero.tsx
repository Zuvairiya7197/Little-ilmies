"use client";

import { Book3D } from "@/components/ui/book-3d";
import Image from "@/components/ui/app-image";
import { Heart } from "lucide-react";
import { useWishlistStore } from "@/lib/store/use-wishlist-store";
import { cn } from "@/lib/utils/cn";
import type { ProductDetail } from "@/types/catalog";
import { BookPreviewCard } from "@/components/book-preview/book-preview-card";
import { isPrintableKit } from "@/lib/product-kind";

/** Mobile & tablet: single cover image with bestseller/sale badge, wishlist
 * heart, and pagination dots — matches app-style PDP design. Desktop keeps
 * the stacked-shadow BookPreviewCard. */
export function ProductMobileHero({ product }: { product: ProductDetail }) {
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const isWishlisted = useWishlistStore((s) => s.items.some((i) => i.productId === product.id));

  const isKit = isPrintableKit(product);
  const dotCount = Math.max(1, Math.min(5, product.previewImages.length || 1));

  return (
    <div className="lg:hidden">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.35rem] bg-gradient-to-b from-ink-100 via-blossom-100 to-cream-100 shadow-card sm:rounded-[1.45rem]">
        {isKit ? (
          // Kits are flat product photos, not books: fill the picture box.
          <Image
            src={product.coverImage}
            alt={`${product.title} printable kit`}
            fill
            sizes="(max-width: 480px) 90vw, 420px"
            priority
            className="object-cover"
          />
        ) : (
          <Book3D
            src={product.coverImage}
            alt={`${product.title} book cover`}
            sizes="(max-width: 480px) 90vw, 420px"
            maxWidth={70}
            maxHeight={82}
            priority
          />
        )}

        {(product.isBestseller || product.isNewArrival) && (
          <span
            className={cn(
              "absolute left-3 top-3 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide",
              product.isBestseller ? "bg-ink-600 text-cream-50" : "bg-teal-500 text-cream-50"
            )}
          >
            {product.isBestseller ? "Bestseller" : "New"}
          </span>
        )}

        <button
          type="button"
          onClick={() =>
            toggleWishlist({
              productId: product.id,
              slug: product.slug,
              title: product.title,
              coverImage: product.coverImage,
            })
          }
          aria-pressed={isWishlisted}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="tap-target absolute right-3 top-3 flex items-center justify-center rounded-full bg-cream-50 text-ink-500 shadow-soft"
        >
          <Heart
            className={cn("h-5 w-5", isWishlisted ? "fill-blossom-500 text-blossom-500" : "text-ink-400")}
            aria-hidden="true"
          />
        </button>
      </div>

      {dotCount > 1 && (
        <div className="-mt-7 flex items-center justify-center gap-2" aria-hidden="true">
          {Array.from({ length: dotCount }).map((_, i) => (
            <span key={i} className={cn("h-2 rounded-full shadow-soft", i === 0 ? "w-2 bg-ink-600" : "w-2 bg-cream-50/80")} />
          ))}
        </div>
      )}

      <BookPreviewCard
        title={product.title}
        coverImage={product.coverImage}
        previewImages={product.previewImages}
        productSlug={product.slug}
        pageCount={product.pageCount}
        hasFreePreview={product.hasFreePreview}
        showCover={false}
        isKit={isKit}
      />
    </div>
  );
}
