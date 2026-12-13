"use client";

import { useState } from "react";
import { Book3D } from "@/components/ui/book-3d";
import Image from "@/components/ui/app-image";
import Link from "next/link";
import { Star, Heart, Eye, ShoppingBag } from "lucide-react";
import type { ProductSummary } from "@/types/catalog";
import { formatPrice } from "@/lib/utils/format";
import { formatAgeRange } from "@/lib/age-range";
import { cn } from "@/lib/utils/cn";
import { useCartStore } from "@/lib/store/use-cart-store";
import { useWishlistStore } from "@/lib/store/use-wishlist-store";
import { useProductPrice } from "@/hooks/use-product-price";
import { BookPreviewModal } from "@/components/book-preview/book-preview-modal";
import { isPrintableKit } from "@/lib/product-kind";

export function ProductCard({ product, tintIndex = 0 }: { product: ProductSummary; tintIndex?: number }) {
  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const isWishlisted = useWishlistStore((s) =>
    s.items.some((i) => i.productId === product.id)
  );

  // Quick add puts the book's primary PDF (colour, else black & white) in
  // the cart. Rent & Read-only books have no quick add — the card links to
  // the product page where the rental is offered.
  const quickAddVariant = product.variants?.find((variant) => variant.format !== "RENT_AND_READ");
  function quickAdd() {
    if (!quickAddVariant || quickAddVariant.format === "RENT_AND_READ") return;
    addItem({
      productId: product.id,
      format: quickAddVariant.format,
      slug: product.slug,
      title: product.title,
      coverImage: product.coverImage,
      prices: quickAddVariant.prices,
      pageCount: product.pageCount,
      isBestseller: product.isBestseller,
      isNewArrival: product.isNewArrival,
    });
  }

  const resolvedPrice = useProductPrice(product);
  const displayPrice = resolvedPrice.salePrice ?? resolvedPrice.regularPrice;
  const isOnSale = Boolean(resolvedPrice.salePrice);
  void tintIndex;
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewImages = product.previewImages ?? [];
  const ageLabel = formatAgeRange(product);
  const previewAvailable = product.hasFreePreview && previewImages.length > 0;
  const isKit = isPrintableKit(product);

  return (
    <div className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl bg-cream-50 shadow-clay transition-transform duration-300 hover:-translate-y-1 has-[a:active]:scale-[0.97] has-[a:active]:duration-100">
      <Link
        href={`/product/${product.slug}`}
        className="absolute inset-0 z-[1]"
        aria-label={`View ${product.title}`}
      />
      <div className="relative overflow-hidden bg-cream-100">
        <div className="relative aspect-[3/4]">
          {isKit ? (
            // A kit is a flat product photo, not a book: it fills the whole
            // picture area instead of standing as a small 3D book.
            <Image
              src={product.coverImage}
              alt={`${product.title} printable kit`}
              fill
              sizes="(max-width: 480px) 45vw, (max-width: 768px) 30vw, (max-width: 1024px) 22vw, 18vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <Book3D
              src={product.coverImage}
              alt={`${product.title} book cover`}
              sizes="(max-width: 480px) 45vw, (max-width: 768px) 30vw, (max-width: 1024px) 22vw, 18vw"
              maxWidth={70}
              maxHeight={78}
            />
          )}
        </div>

        {(product.isBestseller || product.isNewArrival || isOnSale) && (
          <span
            className={cn(
              "absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide xs:text-[11px]",
              isOnSale
                ? "bg-blossom-500 text-cream-50"
                : product.isBestseller
                  ? "bg-ink-600 text-cream-50"
                  : "bg-teal-500 text-cream-50"
            )}
          >
            {isOnSale ? "Sale" : product.isBestseller ? "Bestseller" : "New"}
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
          className="tap-target absolute right-2.5 top-2.5 z-10 flex items-center justify-center rounded-full bg-cream-50 text-ink-500 shadow-soft transition-transform duration-200 hover:scale-125 active:scale-90"
        >
          <Heart
            className={cn(
              "h-4 w-4 transition-colors",
              isWishlisted ? "fill-blossom-500 text-blossom-500 animate-heart-pop" : "text-ink-400"
            )}
            aria-hidden="true"
          />
        </button>

        <div className="absolute inset-x-2.5 bottom-2.5 z-10 hidden lg:flex">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            disabled={!previewAvailable}
            className="tap-target flex items-center gap-1.5 rounded-full bg-cream-50 px-3 py-1.5 text-xs font-semibold text-ink-600 shadow-soft disabled:opacity-60"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Preview
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-sage-600">
          {product.category.name}
        </p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.75rem] font-display text-base font-semibold leading-snug text-ink-700 transition-colors group-hover:text-sage-700">
          {product.title}
        </h3>

        <div className="mt-1.5 flex min-h-4 items-center gap-2 text-xs text-ink-300">
          {product.reviewCount > 0 && (
            <>
              <span className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" aria-hidden="true" />
                {product.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {ageLabel && (
            <>
              <span>{ageLabel}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{product.pageCount}pg</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-lg font-semibold text-ink-700">
              {formatPrice(displayPrice, resolvedPrice.currencyCode)}
              {resolvedPrice.isFallback && <span className="ml-1 text-xs">{resolvedPrice.currencyCode}</span>}
            </span>
            {isOnSale && (
              <span className="text-sm text-ink-300 line-through">
                {formatPrice(resolvedPrice.regularPrice, resolvedPrice.currencyCode)}
              </span>
            )}
          </div>
          {quickAddVariant && (
            <>
              <button
                type="button"
                onClick={quickAdd}
                className="tap-target relative z-10 hidden items-center gap-1.5 rounded-full bg-ink-600 px-4 py-2 text-xs font-semibold text-cream-50 transition-all hover:bg-ink-700 active:scale-95 lg:flex"
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
              <button
                type="button"
                onClick={quickAdd}
                aria-label={`Add ${product.title} to cart`}
                className="tap-target relative z-10 flex shrink-0 items-center justify-center rounded-full bg-ink-600 p-2.5 text-cream-50 transition-all active:scale-95 lg:hidden"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {previewAvailable && (
        <BookPreviewModal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title={product.title}
          coverImage={product.coverImage}
          previewImages={previewImages}
          productSlug={product.slug}
          pageCount={product.pageCount}
          isKit={isKit}
        />
      )}
    </div>
  );
}
