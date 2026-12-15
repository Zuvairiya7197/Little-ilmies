import { z } from "zod";
import { CURRENCIES } from "@/types/pricing";

const supportedCurrencies = Object.keys(CURRENCIES) as [string, ...string[]];

/** A fixed-bundle price box: empty means "no price set" (null), not 0. */
const optionalBundlePrice = z.preprocess(
  (value) => (value === "" || value === null || (typeof value === "number" && Number.isNaN(value)) ? null : value),
  z.coerce.number().min(0, "Prices cannot be negative").nullable().optional()
) as z.ZodType<number | null | undefined>;

export const bundleSizePriceSchema = z.object({
  quantity: z.coerce.number().int().positive("Quantity must be greater than 0"),
  enabled: z.coerce.boolean(),
  prices: z.record(z.enum(supportedCurrencies), z.coerce.number().min(0, "Prices cannot be negative").optional()),
  compareAtPrices: z
    .record(z.enum(supportedCurrencies), z.coerce.number().min(0, "Compare-at prices cannot be negative").optional())
    .default({}),
});

export const bundleFormSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and hyphens only"),
  description: z.string().trim().optional(),
  type: z.enum(["FIXED", "CUSTOM"]).default("FIXED"),
  isActive: z.coerce.boolean().default(true),
  bundlePriceInr: optionalBundlePrice,
  bundlePriceUsd: optionalBundlePrice,
  bundlePriceGbp: optionalBundlePrice,
  bundlePriceAed: optionalBundlePrice,
  productIds: z.array(z.string()).min(2, "Select at least 2 products"),
  sizePrices: z.array(bundleSizePriceSchema).default([]),
}).superRefine((value, ctx) => {
  if (value.type === "FIXED") return;

  if (value.productIds.length < 1) {
    ctx.addIssue({ code: "custom", path: ["productIds"], message: "Select at least one eligible book" });
  }

  const seen = new Set<number>();
  for (const [index, size] of value.sizePrices.entries()) {
    if (seen.has(size.quantity)) {
      ctx.addIssue({ code: "custom", path: ["sizePrices", index, "quantity"], message: "Duplicate quantity" });
    }
    seen.add(size.quantity);

    if (!size.enabled) continue;
    if (size.quantity > value.productIds.length) {
      ctx.addIssue({
        code: "custom",
        path: ["sizePrices", index, "quantity"],
        message: "Enabled quantity cannot exceed eligible books",
      });
    }

    // Custom bundle prices are calculated dynamically from selected books.
    // Rows only control which quantities are available.
  }

  if (!value.sizePrices.some((size) => size.enabled)) {
    ctx.addIssue({ code: "custom", path: ["sizePrices"], message: "Enable at least one bundle size" });
  }
});

export type BundleFormValues = z.infer<typeof bundleFormSchema>;
