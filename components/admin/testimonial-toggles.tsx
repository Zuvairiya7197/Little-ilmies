"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";

/** Published / homepage switches on the testimonials list. */
export function TestimonialToggles({ id, isPublished, featured }: { id: string; isPublished: boolean; featured: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(change: { isPublished?: boolean; featured?: boolean }) {
    setPending(true);
    setError(null);
    const res = await fetch(`/api/admin/testimonials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    }).catch(() => null);
    setPending(false);
    if (!res?.ok) setError("Could not update");
    else router.refresh();
  }

  const pill = (on: boolean) =>
    cn(
      "rounded-full px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-50",
      on ? "bg-sage-500 text-cream-50 hover:bg-sage-600" : "bg-cream-200 text-ink-400 hover:bg-cream-300"
    );

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => toggle({ isPublished: !isPublished })} className={pill(isPublished)} aria-pressed={isPublished}>
          {isPublished ? "Published" : "Hidden"}
        </button>
        <button type="button" disabled={pending || !isPublished} onClick={() => toggle({ featured: !featured })} className={pill(featured && isPublished)} aria-pressed={featured}>
          {featured ? "On homepage" : "Not on homepage"}
        </button>
      </div>
      {error && <p className="text-xs text-gold-700">{error}</p>}
    </div>
  );
}
