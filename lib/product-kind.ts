/**
 * Printable kits (sticker charts, activity kits) are sold like books but are
 * not books, so their pages use "kit" wording and a flat product photo
 * instead of book language. A product is a kit when it is in the
 * "Printable Kits" category — tick that category in the admin form.
 */
export const PRINTABLE_KIT_CATEGORY_SLUG = "printable-kits";

export function isPrintableKit(product: { categorySlugs?: string[] }): boolean {
  return product.categorySlugs?.includes(PRINTABLE_KIT_CATEGORY_SLUG) ?? false;
}

/** "kit" for printable kits, "book" for everything else. */
export function productNoun(product: { categorySlugs?: string[] }): "kit" | "book" {
  return isPrintableKit(product) ? "kit" : "book";
}
