"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Home, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Adds a live review to (or removes it from) the homepage testimonials. */
export function ReviewFeatureButton({ reviewId, featured }: { reviewId: string; featured: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setPending(true);
    setError(null);
    const res = await fetch(`/api/admin/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured: !featured }),
    }).catch(() => null);
    setPending(false);
    if (!res?.ok) setError("Could not update");
    else router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={featured}
        className={cn(
          "flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-50",
          featured ? "bg-teal-500 text-cream-50 hover:bg-teal-600" : "bg-cream-200 text-ink-500 hover:bg-cream-300"
        )}
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Home className="h-3.5 w-3.5" aria-hidden="true" />}
        {featured ? "On homepage" : "Show on homepage"}
      </button>
      {error && <p className="text-xs text-gold-700">{error}</p>}
    </div>
  );
}
