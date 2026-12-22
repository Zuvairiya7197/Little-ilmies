import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { TestimonialForm } from "@/components/admin/testimonial-form";

export const metadata: Metadata = {
  title: "Add testimonial",
  robots: { index: false },
};

export default async function NewTestimonialPage() {
  const products = await prisma.product.findMany({
    where: { archivedAt: null },
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });

  return (
    <div>
      <Link href="/admin/testimonials" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-400 hover:text-ink-600">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Testimonials
      </Link>
      <h1 className="mb-1 font-display text-2xl font-semibold text-ink-700 xs:text-3xl">Add testimonial</h1>
      <p className="mb-6 max-w-xl text-sm text-ink-400">
        Enter the parent&apos;s words exactly as they sent them, and only stars they actually gave.
      </p>
      <TestimonialForm
        products={products}
        initial={{
          source: "WHATSAPP",
          authorName: "",
          authorDetail: "",
          rating: 0,
          title: "",
          body: "",
          sourceUrl: "",
          productId: "",
          givenAt: new Date().toISOString().slice(0, 10),
          youtubeUrl: "",
          isPublished: true,
          featured: true,
          sortOrder: 0,
          images: [],
          video: null,
        }}
      />
    </div>
  );
}
