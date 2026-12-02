import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth/get-session";
import { getPricingSettings } from "@/lib/settings/pricing-settings";
import { welcomeDiscountPercentageFor } from "@/lib/coupons/welcome-discount";

export const dynamic = "force-dynamic";

/**
 * For the checkout page: the welcome offer's size, and whether the person
 * looking at it gets it on this order. Only a preview — create-order checks
 * again and works out the real discount itself.
 */
export async function GET() {
  const [session, settings] = await Promise.all([getAuthSession(), getPricingSettings()]);
  const percentage = settings.welcomeDiscountPercentage;
  const signedIn = Boolean(session?.user?.id);
  const eligible = signedIn && percentage > 0 ? (await welcomeDiscountPercentageFor(session)) > 0 : false;
  return NextResponse.json({ percentage, signedIn, eligible });
}
