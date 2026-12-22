"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/store/site-header";
import { SiteFooter } from "@/components/store/site-footer";
import { MobileBottomNav } from "@/components/store/mobile-bottom-nav";
import { useRentalEligible } from "@/hooks/use-rental-eligible";
import type { Category } from "@/types/catalog";
import type { ActiveSale } from "@/lib/settings/pricing-settings";

/**
 * Wraps every page in the storefront header/footer/mobile nav, except
 * /admin and /read/[productId] — the admin panel has its own sidebar/
 * layout, and the Rent & Read reader is a deliberately full-screen,
 * distraction-free view (RentalReader renders its own h-screen main
 * with its own header/toolbar) — neither should show the customer-
 * facing storefront chrome around it. usePathname() (client-side) is
 * used instead of reading the route server-side in the root layout,
 * since that requires forwarding a custom header through middleware,
 * which proved unreliable in production behind this site's Cloudflare
 * proxy in front of Vercel.
 */
export function StorefrontChrome({
  categories,
  activeSale = null,
  welcomeDiscountPercentage = 0,
  children,
}: {
  categories: Pick<Category, "id" | "slug" | "name" | "parentId">[];
  /** The named seasonal sale running now, shown in the announcement bar. */
  activeSale?: ActiveSale | null;
  /** First-order offer for signed-in buyers, advertised in the announcement bar. */
  welcomeDiscountPercentage?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const showRentAndRead = useRentalEligible() === true;
  const isChromeless = pathname?.startsWith("/admin") || pathname?.startsWith("/read/");

  if (isChromeless) {
    return (
      <main id="main-content" className="flex-1">
        {children}
      </main>
    );
  }

  return (
    <>
      <SiteHeader showRentAndRead={showRentAndRead} categories={categories} activeSale={activeSale}
        welcomeDiscountPercentage={welcomeDiscountPercentage}
      />
      {/* overflow-x-clip: anything wider than the screen is cut off here rather
          than letting the page slide sideways on phones (iOS Safari ignores
          overflow on <html>/<body>). "clip", unlike "hidden", keeps sticky
          elements inside working. */}
      <main id="main-content" className="flex-1 overflow-x-clip">
        {children}
      </main>
      <div className="overflow-x-clip pb-20 xl:pb-0">
        <SiteFooter />
      </div>
      <MobileBottomNav />
    </>
  );
}
