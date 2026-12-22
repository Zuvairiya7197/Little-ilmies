import { BadgeCheck, Heart, Mail, MessageCircle, ShoppingBag, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { TestimonialKind } from "@/types/testimonial";

export const sourceInfo: Record<
  TestimonialKind,
  { label: string; icon: LucideIcon; className: string; verifyLabel: string }
> = {
  buyer: { label: "Verified buyer", icon: BadgeCheck, className: "bg-sage-50 text-sage-700", verifyLabel: "View original" },
  "gifted-review": { label: "Gifted copy", icon: Heart, className: "bg-blossom-50 text-blossom-600", verifyLabel: "View original" },
  gifted: { label: "Gifted copy", icon: Heart, className: "bg-blossom-50 text-blossom-600", verifyLabel: "View original" },
  amazon: { label: "Amazon review", icon: ShoppingBag, className: "bg-sunny-50 text-sunny-700", verifyLabel: "Read it on Amazon" },
  whatsapp: { label: "WhatsApp message", icon: MessageCircle, className: "bg-teal-50 text-teal-700", verifyLabel: "View original" },
  customer: { label: "Message from a parent", icon: Mail, className: "bg-ink-50 text-ink-500", verifyLabel: "View original" },
};

export function SourceBadge({ kind, className }: { kind: TestimonialKind; className?: string }) {
  const { label, icon: Icon, className: colors } = sourceInfo[kind];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold", colors, className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
