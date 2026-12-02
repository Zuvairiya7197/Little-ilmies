import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import "@/styles/globals.css";
import { getPricingSettings } from "@/lib/settings/pricing-settings";
import { StorefrontChrome } from "@/components/store/storefront-chrome";
import { AuthSessionProvider } from "@/components/providers/session-provider";
import { CartSync } from "@/components/store/cart-sync";
import { ActiveStateFix } from "@/components/providers/active-state-fix";
import { JsonLd } from "@/components/seo/json-ld";
import { MetaPixel } from "@/components/seo/meta-pixel";
import { CookieConsentBanner } from "@/components/seo/cookie-consent";
import { organizationSchema, websiteSchema } from "@/lib/seo/schema";
import { getAllCategories } from "@/lib/db/catalog";
import { getSiteUrl } from "@/lib/site-url";

// Don't read headers() or cookies() here: that would make every page on the
// site render per visit, waking the free-tier database. Per-visitor state
// belongs in the browser (see hooks/use-rental-eligible.ts). Admin saves
// clear this cache straight away through revalidateCatalogPaths().
export const revalidate = 86400;

const baloo = Baloo_2({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Little Ilmies — Islamic & Educational E-Books for Young Hearts",
    template: "%s — Little Ilmies",
  },
  description:
    "Authentic, printable, child-friendly Islamic and educational e-books for young Muslim hearts. Instant digital downloads, designed for home, madrasa, and homeschooling.",
  keywords: [
    "Islamic e-books for kids",
    "Islamic books for children",
    "Muslim kids books",
    "printable Islamic worksheets",
    "stories of the prophets for kids",
  ],
  openGraph: {
    type: "website",
    siteName: "Little Ilmies",
    title: "Little Ilmies — Islamic & Educational E-Books for Young Hearts",
    description:
      "Authentic, printable, child-friendly Islamic and educational e-books for young Muslim hearts.",
    url: siteUrl,
    images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: "Little Ilmies" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Little Ilmies — Islamic & Educational E-Books for Young Hearts",
    description:
      "Authentic, printable, child-friendly Islamic and educational e-books for young Muslim hearts.",
    images: ["/images/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  // /favicon.ico comes from app/favicon.ico; the manifest from app/manifest.ts.
  icons: {
    icon: [
      { url: "/images/favicon_io/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/images/favicon_io/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    // iOS fills transparency with black, so this copy is flattened onto white.
    apple: [{ url: "/images/favicon_io/apple-touch-icon-solid.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#F0F5FA",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // If the DB is unreachable at build/render time, fall back to the
  // curated nav alone rather than breaking every page's chrome — same
  // philosophy as app/sitemap.ts and generateStaticParams elsewhere.
  const [categories, pricing] = await Promise.all([
    getAllCategories().catch(() => []),
    getPricingSettings().catch(() => null),
  ]);
  const activeSale = pricing?.activeSale?.name ? pricing.activeSale : null;
  const welcomeDiscountPercentage = pricing?.welcomeDiscountPercentage ?? 0;

  return (
    <html lang="en" className={`${baloo.variable} ${nunito.variable}`}>
      <body className="flex min-h-screen flex-col bg-cream font-sans text-ink-500">
        <ActiveStateFix />
        <MetaPixel />
        <CookieConsentBanner />
        <JsonLd data={organizationSchema()} />
        <JsonLd data={websiteSchema()} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink-500 focus:px-5 focus:py-3 focus:text-cream-50"
        >
          Skip to main content
        </a>
        <AuthSessionProvider>
          <CartSync />
          <StorefrontChrome
            categories={categories}
            activeSale={activeSale}
            welcomeDiscountPercentage={welcomeDiscountPercentage}
          >
            {children}
          </StorefrontChrome>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
