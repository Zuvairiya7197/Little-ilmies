import { prisma } from "@/lib/db/prisma";
import { getPricingSettings } from "@/lib/settings/pricing-settings";
import { normalizeEmail } from "@/lib/coupons/normalize-email";

/**
 * The welcome discount: a percentage off a buyer's first paid order, for
 * buyers who are signed in. It is never a coupon code, so it can't be
 * shared, and it never stacks with a coupon — checkout uses whichever of
 * the two saves the buyer more.
 *
 * "First order" means no paid order yet on the signed-in account, on its
 * email, or on the email typed at checkout. Emails are compared as one
 * inbox (see normalizeEmail), so "+tag" or Gmail-dot variants don't count
 * as a new customer.
 */
export async function hasPaidOrderBefore(userId: string, emails: string[]) {
  const inboxes = new Set(emails.filter(Boolean).map(normalizeEmail));
  // Narrow the lookup to orders that could be the same inbox (same first
  // letter, same domain), then compare normalised addresses exactly.
  const emailFilters = [...inboxes].map((inbox) => {
    const [local, domain] = inbox.split("@");
    return {
      AND: [
        { buyerEmail: { startsWith: local.charAt(0), mode: "insensitive" as const } },
        { buyerEmail: { endsWith: `@${domain}`, mode: "insensitive" as const } },
      ],
    };
  });
  const paid = await prisma.order.findMany({
    where: { status: "PAID", OR: [{ userId }, ...emailFilters] },
    select: { userId: true, buyerEmail: true },
  });
  return paid.some((order) => order.userId === userId || inboxes.has(normalizeEmail(order.buyerEmail)));
}

/** The welcome percentage this buyer gets now (0 when not eligible). */
export async function welcomeDiscountPercentageFor(
  session: { user?: { id?: string | null; email?: string | null } } | null,
  buyerEmail?: string
) {
  const userId = session?.user?.id;
  if (!userId) return 0;
  const { welcomeDiscountPercentage } = await getPricingSettings();
  if (welcomeDiscountPercentage <= 0) return 0;
  const emails = [session.user?.email ?? "", buyerEmail ?? ""];
  return (await hasPaidOrderBefore(userId, emails)) ? 0 : welcomeDiscountPercentage;
}
