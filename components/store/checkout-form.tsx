"use client";

import { useEffect, useState } from "react";
import Image from "@/components/ui/app-image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  ShieldCheck,
  Lock,
  Loader2,
  AlertTriangle,
  Mail,
  ChevronRight,
  Smartphone,
  CreditCard,
  Landmark,
  Wallet,
  Headset,
  Heart,
  Download,
  BookOpen,
  Apple,
} from "lucide-react";
import { cashfreeCheckoutSchema, checkoutSchema, type CheckoutFormValues } from "@/lib/validation/checkout";
import { useCartLineItems } from "@/hooks/use-cart-line-items";
import { useCartStore } from "@/lib/store/use-cart-store";
import { BankTransferOption } from "@/components/store/bank-transfer-option";
import { CouponField, type AppliedCoupon } from "@/components/store/coupon-field";
import { couponDiscount } from "@/lib/coupons/discount";
import { useCashfreeScript } from "@/hooks/use-cashfree-script";
import { useRazorpayScript } from "@/hooks/use-razorpay-script";
import { formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { RENTAL_DURATION_DAYS } from "@/lib/rentals/config";
import { isPaypalSupportedCurrency, PAYPAL_UNSUPPORTED_CURRENCIES } from "@/lib/payments/paypal";
import type { BankTransferInfo } from "@/lib/payments/bank-transfer";
import type { PaymentProviderId } from "@/lib/payments/provider";

type PaymentMethod = "upi" | "card" | "netbanking" | "wallet" | "paypal" | "applepay";

const paymentMethods: { id: PaymentMethod; label: string; description: string; icon: typeof Smartphone; badge?: string }[] = [
  { id: "upi", label: "UPI", description: "Pay using any UPI app", icon: Smartphone },
  { id: "card", label: "Credit / Debit Card", description: "Visa, Mastercard, RuPay — or a card saved in Google Pay", icon: CreditCard },
  { id: "netbanking", label: "Net Banking", description: "All major banks supported", icon: Landmark },
  { id: "wallet", label: "Paytm Wallet", description: "Fast and secure payment", icon: Wallet },
  { id: "paypal", label: "PayPal", description: "Pay with your PayPal account", icon: Wallet },
  { id: "applepay", label: "Apple Pay", description: "Pay with Face ID or Touch ID", icon: Apple },
];

// PayPal can only collect international currencies (Razorpay rejects it for
// INR), so it's offered to non-INR buyers only. It leads that list because
// our account isn't eligible for international bank transfers, making
// PayPal the most reliable route for overseas buyers.
const inrPaymentMethodIds: PaymentMethod[] = ["upi", "card", "netbanking", "wallet"];
const internationalPaymentMethodIds: PaymentMethod[] = ["paypal", "card"];
// PayPal doesn't support every currency we price in (AED isn't one of its
// currencies), so those checkouts start with cards only. If the card fails,
// the buyer is offered PayPal at the USD price instead.
const cardOnlyPaymentMethodIds: PaymentMethod[] = ["card"];

function getPaymentMethodIdsForCurrency(currencyCode: string | undefined, canUseApplePay: boolean): PaymentMethod[] {
  if (currencyCode === "INR") return inrPaymentMethodIds;
  const ids = currencyCode && !isPaypalSupportedCurrency(currencyCode)
    ? cardOnlyPaymentMethodIds
    : internationalPaymentMethodIds;
  // Our Apple Pay is international-only, so it's offered to non-INR buyers,
  // and only on a device/browser that reports Apple Pay is set up.
  return canUseApplePay ? ["applepay", ...ids] : ids;
}

type ApplePaySessionLike = { canMakePayments(): boolean };

function detectApplePay(): boolean {
  try {
    const session = (window as unknown as { ApplePaySession?: ApplePaySessionLike }).ApplePaySession;
    return Boolean(session?.canMakePayments());
  } catch {
    return false;
  }
}

const mobileTrustPoints = [
  { label: "Instant Download", description: "Start reading right away", icon: Download, iconColor: "text-ink-500" },
  { label: "Secure Checkout", description: "100% safe & trusted", icon: ShieldCheck, iconColor: "text-sage-600" },
  { label: "Support 24/7", description: "We're here to help", icon: Headset, iconColor: "text-teal-600" },
  { label: "Loved by Families", description: "Thousands of happy parents", icon: Heart, iconColor: "text-blossom-500" },
] as const;

function getRazorpayMethodConfig(method: PaymentMethod) {
  // Razorpay has no method key for Apple Pay — it adds the button itself on
  // eligible devices — so this checkout leaves its method list unfiltered.
  if (method === "applepay") return undefined;
  return {
    netbanking: method === "netbanking",
    card: method === "card",
    upi: method === "upi",
    // Razorpay treats PayPal as a wallet, not a method of its own.
    wallet: method === "wallet" || method === "paypal",
  };
}

function getRazorpayDisplayConfig(method: PaymentMethod, currencyCode: string) {
  if (method === "applepay") {
    return {
      // Razorpay's default list is where its Apple Pay button lives; cards
      // stay alongside it in case the wallet payment is declined.
      ...(isPaypalSupportedCurrency(currencyCode) ? {} : { hide: [{ method: "wallet", wallets: ["paypal"] }] }),
      preferences: {
        show_default_blocks: true,
      },
    };
  }

  if (method === "paypal") {
    return {
      blocks: {
        paypal: {
          name: "Pay with PayPal",
          instruments: [{ method: "wallet", wallets: ["paypal"] }],
        },
      },
      sequence: ["block.paypal"],
      preferences: {
        show_default_blocks: false,
      },
    };
  }

  return {
    sequence: [method],
    // Enabling wallets would otherwise also surface PayPal, which can't
    // collect INR and fails at payment time.
    hide: [{ method: "wallet", wallets: ["paypal"] }],
    preferences: {
      show_default_blocks: false,
    },
  };
}

export function CheckoutForm({
  paymentProvider,
  bankTransfer,
  mobilePhase,
  onMobilePhaseChange,
}: {
  paymentProvider: PaymentProviderId;
  bankTransfer: BankTransferInfo | null;
  mobilePhase: "details" | "payment";
  onMobilePhaseChange: (phase: "details" | "payment") => void;
}) {
  const router = useRouter();
  const lineItems = useCartLineItems();
  const clearCart = useCartStore((s) => s.clear);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPaypalFallback, setShowPaypalFallback] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [canUseApplePay, setCanUseApplePay] = useState(false);
  const [isPlacingBankTransfer, setIsPlacingBankTransfer] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const isCashfree = paymentProvider === "cashfree";
  const isRazorpayReady = useRazorpayScript(!isCashfree);
  const isCashfreeReady = useCashfreeScript(isCashfree);

  // ApplePaySession only exists in Safari on Apple devices, so this is read
  // after mount to keep the server render identical.
  useEffect(() => {
    setCanUseApplePay(detectApplePay());
  }, []);

  const subtotal = lineItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const regularSubtotal = lineItems.reduce((sum, i) => sum + i.regularUnitPrice * i.quantity, 0);
  const savings = Math.max(0, regularSubtotal - subtotal);
  // Removing books after applying a coupon can drop the order below the
  // coupon minimum; the coupon is then dropped too (the server would refuse it).
  useEffect(() => {
    if (appliedCoupon && subtotal < appliedCoupon.minimum) setAppliedCoupon(null);
  }, [appliedCoupon, subtotal]);
  const couponAmount = appliedCoupon && subtotal >= appliedCoupon.minimum ? couponDiscount(appliedCoupon, subtotal) : 0;
  const currencyCode = lineItems[0]?.currencyCode;
  const isInrCheckout = currencyCode === "INR";
  const allowedPaymentMethodIds = getPaymentMethodIdsForCurrency(currencyCode, canUseApplePay);
  // Ordered by the allowed list, with its first entry marked as recommended.
  const availablePaymentMethods = allowedPaymentMethodIds.map((id, index) => {
    const method = paymentMethods.find((m) => m.id === id)!;
    return index === 0 ? { ...method, badge: "Recommended" } : method;
  });

  const { data: session, status: sessionStatus } = useSession();
  const isLoggedIn = sessionStatus === "authenticated";

  // Welcome offer: % off a signed-in buyer's first paid order. Fetched for
  // guests too, so the sign-in link can say what signing in is worth.
  const [welcomeOffer, setWelcomeOffer] = useState<{ percentage: number; eligible: boolean } | null>(null);
  useEffect(() => {
    if (sessionStatus === "loading") return;
    let cancelled = false;
    fetch("/api/checkout/welcome-offer", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setWelcomeOffer({ percentage: data.percentage, eligible: data.eligible });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sessionStatus]);
  const welcomeAmount =
    welcomeOffer?.eligible && welcomeOffer.percentage > 0
      ? couponDiscount({ type: "PERCENTAGE", value: welcomeOffer.percentage }, subtotal)
      : 0;
  // Never both: the buyer gets whichever saves more (the server does the same).
  const useWelcome = welcomeAmount > 0 && welcomeAmount >= couponAmount;
  const orderDiscount = useWelcome ? welcomeAmount : couponAmount;
  const total = subtotal - orderDiscount;
  const totalSavings = savings + orderDiscount;

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(isCashfree ? cashfreeCheckoutSchema : checkoutSchema),
  });

  // Prefill with the logged-in buyer's email instead of leaving it blank —
  // they already told us who they are, no need to make them retype it.
  useEffect(() => {
    if (session?.user?.email) {
      setValue("email", session.user.email, { shouldValidate: true });
    }
  }, [session?.user?.email, setValue]);

  // Reward coupons are tied to an email, so a coupon checked against the old
  // email has to be applied again.
  const email = watch("email");
  useEffect(() => {
    setAppliedCoupon(null);
  }, [email]);

  useEffect(() => {
    if (!availablePaymentMethods.some((method) => method.id === paymentMethod)) {
      setPaymentMethod(availablePaymentMethods[0]?.id ?? "card");
    }
  }, [availablePaymentMethods, paymentMethod]);

  function goToPayment() {
    onMobilePhaseChange("payment");
  }

  // Only product identity, never an amount or currency — the server prices
  // everything itself. See app/api/checkout/create-order.
  const checkoutItems = lineItems.map((item) =>
    item.type === "CUSTOM_BUNDLE"
      ? {
          type: "CUSTOM_BUNDLE",
          bundleId: item.bundleId,
          quantity: item.bundleSize,
          selectedProductIds: item.selectedBooks?.map((book) => book.id) ?? [],
        }
      : item.type === "RENTAL"
        ? { type: "RENTAL", productId: item.productId, quantity: 1 }
      : item.type === "UPGRADE"
        ? { type: "UPGRADE", productId: item.productId, format: item.format, quantity: 1 }
      : { type: "PRODUCT", productId: item.productId, format: item.format, quantity: item.quantity }
  );

  /** Reserves the order (with any coupon) and opens its payment
   * instructions; the books unlock once the shop confirms the transfer. */
  async function placeBankTransferOrder(values: CheckoutFormValues) {
    setIsPlacingBankTransfer(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerName: values.fullName,
          buyerEmail: values.email,
          buyerPhone: values.phone,
          couponCode: appliedCoupon?.code,
          paymentMethod: "BANK_TRANSFER",
          items: checkoutItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "Could not place your order. Please try again.");
        return;
      }
      clearCart();
      router.push(`/bank-transfer/${data.orderId}`);
    } catch {
      setSubmitError("Something went wrong. Please check your connection and try again.");
    } finally {
      setIsPlacingBankTransfer(false);
    }
  }

  async function onSubmit(values: CheckoutFormValues, { paypalFallback = false } = {}) {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      // The server re-prices every item from ProductPrice using a
      // backend-verified region — this request never sends an amount or
      // currency, only product identity. See app/api/checkout/create-order.
      const createRes = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerName: values.fullName,
          buyerEmail: values.email,
          buyerPhone: values.phone,
          couponCode: appliedCoupon?.code,
          paypalFallback,
          items: checkoutItems,
        }),
      });

      const createData = await createRes.json();
      if (!createRes.ok) {
        setSubmitError(createData.error ?? "Could not start checkout. Please try again.");
        return;
      }

      // Cashfree takes the buyer to its own page to choose a method and pay.
      // They come back through /api/checkout/cashfree-return.
      if (createData.provider === "cashfree") {
        if (!isCashfreeReady || !window.Cashfree) {
          setSubmitError("Payment is still loading — please try again in a moment.");
          return;
        }
        await window.Cashfree({ mode: createData.cashfreeMode }).checkout({
          paymentSessionId: createData.paymentSessionId,
          redirectTarget: "_self",
        });
        return;
      }

      if (!isRazorpayReady || !window.Razorpay) {
        setSubmitError("Payment is still loading — please try again in a moment.");
        return;
      }

      // The server decides the final currency, so re-check the selection
      // against it rather than trusting what the UI showed.
      const allowedForOrder = getPaymentMethodIdsForCurrency(createData.currencyCode, canUseApplePay);
      const requestedPaymentMethod: PaymentMethod = paypalFallback ? "paypal" : paymentMethod;
      const selectedPaymentMethod: PaymentMethod = allowedForOrder.includes(requestedPaymentMethod)
        ? requestedPaymentMethod
        : allowedForOrder[0];

      const razorpay = new window.Razorpay({
        key: createData.razorpayKeyId,
        amount: createData.amount,
        currency: createData.currencyCode,
        order_id: createData.razorpayOrderId,
        name: "Little Ilmies",
        description: lineItems.some((item) => item.type === "RENTAL")
          ? "Rent & Read access"
          : "Digital e-book purchase",
        prefill: { name: values.fullName, email: values.email },
        theme: { color: "#4B449D" },
        // Keep Razorpay Checkout aligned with the payment method selected in
        // our UI instead of showing its generic/default method list.
        method: getRazorpayMethodConfig(selectedPaymentMethod),
        display: getRazorpayDisplayConfig(selectedPaymentMethod, createData.currencyCode),
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/checkout/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: createData.orderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });

          if (verifyRes.ok) {
            clearCart();
            const isRentalOrder = lineItems.some((item) => item.type === "RENTAL");
            router.push(
              `/payment-success?email=${encodeURIComponent(values.email)}${isRentalOrder ? "&type=rental" : ""}`
            );
          } else {
            router.push("/payment-failed");
          }
        },
        modal: {
          ondismiss: () => setIsSubmitting(false),
        },
      });

      // A failed card in a currency PayPal can't collect (AED) unlocks the
      // PayPal-in-USD fallback once the buyer closes the Razorpay window.
      if (
        (selectedPaymentMethod === "card" || selectedPaymentMethod === "applepay") &&
        PAYPAL_UNSUPPORTED_CURRENCIES.has(createData.currencyCode)
      ) {
        razorpay.on("payment.failed", () => setShowPaypalFallback(true));
      }

      razorpay.open();
    } catch {
      setSubmitError("Something went wrong. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(values))} className="flex flex-col gap-6" noValidate>
      {/* Contact Information — single registered instance shared by both breakpoints
          (two DOM inputs bound to the same react-hook-form field name would fight
          over which one's value wins at validation time), just restyled per size. */}
      <div className={cn("rounded-3xl bg-cream-50 p-5 shadow-clay-sm", mobilePhase === "payment" && "hidden")}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-ink-700">
            <span>Contact Information</span>
          </h2>
          {isLoggedIn ? (
            <span className="shrink-0 text-sm text-ink-400">
              Signed in as <span className="font-semibold text-sage-700">{session?.user?.email}</span>
            </span>
          ) : (
            <Link href="/login?callbackUrl=/checkout" className="shrink-0 text-sm text-ink-400">
              {welcomeOffer && welcomeOffer.percentage > 0 ? (
                <>
                  <span className="font-semibold text-blossom-600">Sign in</span> and get {welcomeOffer.percentage}% off your
                  first order
                </>
              ) : (
                <>
                  Already have an account? <span className="font-semibold text-blossom-600">Login</span>
                </>
              )}
            </Link>
          )}
        </div>

        <div className="relative mt-4">
          <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" aria-hidden="true" />
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            {...register("email")}
            className="store-input rounded-2xl pl-11"
            placeholder="Email address"
          />
        </div>
        {errors.email && (
          <p id="email-error" role="alert" className="mt-1.5 text-xs text-gold-700">
            {errors.email.message}
          </p>
        )}

        <div className="mt-3">
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
            {...register("fullName")}
            className="store-input rounded-2xl"
            placeholder="Full name"
          />
        </div>
        {errors.fullName && (
          <p id="fullName-error" role="alert" className="mt-1.5 text-xs text-gold-700">
            {errors.fullName.message}
          </p>
        )}

        {isCashfree && (
          <>
            <div className="mt-3">
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                {...register("phone")}
                className="store-input rounded-2xl"
                placeholder={isInrCheckout ? "Mobile number" : "Mobile number with country code, e.g. +44"}
              />
            </div>
            {errors.phone && (
              <p id="phone-error" role="alert" className="mt-1.5 text-xs text-gold-700">
                {errors.phone.message}
              </p>
            )}
          </>
        )}

        <label className="mt-3 flex items-center gap-2.5 text-sm text-ink-500">
          <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-ink-200 text-ink-600" />
          Email me order updates and offers
        </label>
      </div>

      {/* Mobile & tablet: Order Items, matches app-style checkout design */}
      {mobilePhase === "details" && (
        <div className="flex flex-col gap-6">
          {lineItems.some((item) => item.type === "RENTAL") && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-sage-50 p-3.5 text-xs font-semibold text-sage-800">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Order type: Rental. Rent &amp; Read gives{" "}
                {lineItems.find((item) => item.type === "RENTAL")?.formatLabel?.replace("Rent & Read · ", "") ??
                  `${RENTAL_DURATION_DAYS} days`}{" "}
                of online reading access —
                no download. This is separate from any Buy &amp; Download items in your cart.
              </span>
            </div>
          )}

          <div className="rounded-3xl bg-cream-50 p-5 shadow-clay-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-ink-700">Order Items ({lineItems.length})</h2>
              <Link href="/cart" className="shrink-0 text-sm font-semibold text-blossom-600">
                Edit Cart
              </Link>
            </div>

            <ul className="mt-3 flex flex-col divide-y divide-ink-100">
              {lineItems.map((item) => (
                <li key={item.cartItemId} className="flex items-center gap-3 py-3">
                  <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-cream-200">
                    <Image src={item.coverImage} alt="" fill sizes="44px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-semibold text-ink-700">{item.title}</p>
                    <p className="mt-0.5 text-sm text-ink-400">
                      {item.type === "CUSTOM_BUNDLE" && item.bundleSize ? `${item.bundleSize} books - ` : ""}
                      {item.type === "UPGRADE" ? "Upgrade to permanent ownership - " : ""}
                      {item.formatLabel ? `${item.formatLabel} - ` : ""}
                      {formatPrice(item.unitPrice, item.currencyCode)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-cream-100 px-3 py-1.5 text-xs font-semibold text-ink-500">
                    Qty: {item.quantity}
                  </span>
                </li>
              ))}
            </ul>

            <CouponField
              applied={appliedCoupon}
              onApply={setAppliedCoupon}
              getEmail={() => getValues("email") ?? ""}
              currencyCode={currencyCode}
              subtotal={subtotal}
            />
          </div>
        </div>
      )}

      {/* Mobile & tablet: Payment phase — method picker + order summary + trust points, matches app-style checkout design */}
      {mobilePhase === "payment" && (
        <div className="flex flex-col gap-6">
          {totalSavings > 0 && (
            <div className="flex items-center gap-4 rounded-3xl bg-sage-50 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream-50 text-sage-700 shadow-soft">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-sage-800">
                You&apos;re saving {formatPrice(totalSavings, currencyCode)} on this order!
              </p>
            </div>
          )}

          <div className="rounded-3xl bg-cream-50 p-5 shadow-clay-sm">
            <h2 className="font-display text-lg font-bold text-ink-700">Payment Methods</h2>
            {isCashfree && (
              <p className="mt-3 text-sm text-ink-500">
                You&apos;ll choose how to pay on Cashfree&apos;s secure page next.
              </p>
            )}
            <div className={cn("mt-3 flex flex-col gap-3", isCashfree && "hidden")}>
              {availablePaymentMethods.map(({ id, label, description, icon: Icon, badge }) => (
                <label
                  key={id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3.5 transition-colors",
                    paymentMethod === id ? "border-ink-500 bg-ink-50/40" : "border-transparent bg-cream-100"
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === id}
                    onChange={() => setPaymentMethod(id)}
                    className="h-4 w-4 shrink-0 text-ink-600"
                  />
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cream-50 text-ink-500 shadow-soft">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink-700">{label}</span>
                      {badge && (
                        <span className="rounded-full bg-sage-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sage-700">
                          {badge}
                        </span>
                      )}
                    </span>
                    <span className="block text-xs text-ink-400">{description}</span>
                  </span>
                </label>
              ))}
            </div>

            {!isCashfree && !isInrCheckout && !allowedPaymentMethodIds.includes("paypal") && (
              <p className="mt-3 rounded-2xl bg-ink-50 px-3.5 py-3 text-xs font-semibold text-ink-500">
                International orders are processed by card for {currencyCode ?? "your selected currency"} checkout.
              </p>
            )}

            {showPaypalFallback && (
              <div className="mt-3 rounded-2xl bg-gold-50 px-3.5 py-3 text-sm text-gold-700">
                <p className="font-semibold">Card not going through?</p>
                <p className="mt-1 text-xs">
                  You can pay with PayPal instead. PayPal doesn&apos;t support {currencyCode}, so you&apos;ll be
                  charged our US dollar price — PayPal shows the exact amount before you confirm.
                </p>
                <button
                  type="button"
                  onClick={handleSubmit((values) => onSubmit(values, { paypalFallback: true }))}
                  disabled={isSubmitting}
                  className="btn-primary mt-3 w-full disabled:opacity-60"
                >
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  Pay with PayPal (USD)
                </button>
              </div>
            )}

            <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-sage-50 p-3.5 text-xs font-semibold text-sage-800">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              100% Secure Payments — your payment details are safe with us.
            </div>
          </div>

          {!isInrCheckout && bankTransfer && currencyCode && (
            <BankTransferOption
              total={formatPrice(total, currencyCode)}
              onPlaceOrder={handleSubmit(placeBankTransferOrder)}
              isPlacing={isPlacingBankTransfer}
              accountEmail={isLoggedIn ? (session?.user?.email ?? null) : null}
            />
          )}

          <div className="rounded-3xl bg-cream-50 p-5 shadow-clay-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-ink-700">Order Summary</h2>
              <span className="text-sm font-semibold text-blossom-600">{lineItems.length} Items</span>
            </div>
            <div className="mt-3 flex flex-col gap-2 border-t border-ink-100 pt-3 text-sm">
              <div className="flex items-center justify-between text-ink-400">
                <span>Subtotal</span>
                <span>{currencyCode ? formatPrice(regularSubtotal, currencyCode) : null}</span>
              </div>
              {savings > 0 && (
                <div className="flex items-center justify-between text-blossom-600">
                  <span>Discount</span>
                  <span>- {formatPrice(savings, currencyCode)}</span>
                </div>
              )}
              {useWelcome && (
                <div className="flex items-center justify-between text-sage-700">
                  <span>Welcome discount ({welcomeOffer?.percentage}% off your first order)</span>
                  <span>- {formatPrice(welcomeAmount, currencyCode)}</span>
                </div>
              )}
              {useWelcome && appliedCoupon && (
                <p className="text-xs text-ink-400">
                  Your welcome discount saves more than coupon {appliedCoupon.code}, so we used that. Keep the coupon for a
                  later order.
                </p>
              )}
              {!useWelcome && appliedCoupon && couponAmount > 0 && (
                <div className="flex items-center justify-between text-sage-700">
                  <span>
                    Coupon <span className="font-mono">{appliedCoupon.code}</span>
                  </span>
                  <span>- {formatPrice(couponAmount, currencyCode)}</span>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between border-t border-ink-100 pt-3 font-display text-lg font-semibold text-ink-700">
                <span>Total Amount</span>
                <span>{currencyCode ? formatPrice(total, currencyCode) : null}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-3xl bg-cream-50 p-4 shadow-clay-sm">
            {mobileTrustPoints.map(({ label, description, icon: Icon, iconColor }) => (
              <div key={label} className="flex items-start gap-2">
                <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", iconColor)} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold leading-tight text-ink-600">{label}</p>
                  <p className="mt-0.5 text-[11px] leading-tight text-ink-300">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {submitError && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-gold-50 px-3.5 py-2.5 text-sm text-gold-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {submitError}
        </p>
      )}

      <div
        style={{ bottom: "var(--mobile-nav-height)" }}
        className="fixed inset-x-0 z-40 flex items-center gap-3 border-t border-ink-100 bg-cream-50/95 px-4 py-3 shadow-lifted backdrop-blur lg:inset-x-auto lg:left-1/2 lg:bottom-6 lg:w-[min(42rem,calc(100%-3rem))] lg:-translate-x-1/2 lg:justify-center lg:rounded-3xl lg:border lg:px-5"
      >
        <div className="min-w-0 shrink-0 lg:w-40">
          <p className="text-xs text-ink-300">Total Amount</p>
          <p className="font-display text-lg font-bold text-ink-700">
            {currencyCode ? formatPrice(total, currencyCode) : ""}
          </p>
          {totalSavings > 0 && (
            <p className="text-xs font-semibold text-sage-600">
              You save {formatPrice(totalSavings, currencyCode)}
            </p>
          )}
        </div>
        {mobilePhase === "details" ? (
          <button
            type="button"
            onClick={handleSubmit(goToPayment)}
            disabled={lineItems.length === 0}
            className="btn-primary min-w-0 flex-1 disabled:opacity-60 lg:max-w-md"
          >
            Continue to Payment
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={isSubmitting || lineItems.length === 0}
            className="btn-primary min-w-0 flex-1 disabled:opacity-60 lg:max-w-md"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <>
                <Lock className="h-4 w-4" aria-hidden="true" />
                Pay Securely {currencyCode ? formatPrice(total, currencyCode) : ""}
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
