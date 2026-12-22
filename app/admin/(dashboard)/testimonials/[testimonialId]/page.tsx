import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { TestimonialForm } from "@/components/admin/testimonial-form";
import { testimonialAssetUrl } from "@/lib/testimonials/asset-url";
import { testimonialThumbKey } from "@/lib/testimonials/assets";

export const metadata: Metadata = {
  title: "Edit testimonial",
  robots: { index: false },
};

interface PageProps {
  params: Promise<{ testimonialId: string }>;
}

export default async function EditTestimonialPage({ params }: PageProps) {
  const { testimonialId } = await params;
  const [t, products] = await Promise.all([
    prisma.testimonial.findUnique({ where: { id: testimonialId } }),
    prisma.product.findMany({ where: { archivedAt: null }, orderBy: { title: "asc" }, select: { id: true, title: true } }),
  ]);
  if (!t) notFound();

  return (
    <div>
      <Link href="/admin/testimonials" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-400 hover:text-ink-600">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Testimonials
      </Link>
      <h1 className="mb-6 font-display text-2xl font-semibold text-ink-700 xs:text-3xl">Edit testimonial</h1>
      <TestimonialForm
        products={products}
        initial={{
          id: t.id,
          source: t.source,
          authorName: t.authorName,
          authorDetail: t.authorDetail ?? "",
          rating: t.rating ?? 0,
          title: t.title ?? "",
          body: t.body,
          sourceUrl: t.sourceUrl ?? "",
          productId: t.productId ?? "",
          givenAt: t.givenAt.toISOString().slice(0, 10),
          youtubeUrl: t.youtubeId ? `https://youtu.be/${t.youtubeId}` : "",
          isPublished: t.isPublished,
          featured: t.featured,
          sortOrder: t.sortOrder,
          images: t.imagePaths.map((key) => ({ key, preview: testimonialAssetUrl(testimonialThumbKey(key) ?? key) })),
          video: t.videoPath
            ? { key: t.videoPath, posterKey: t.videoPosterPath, preview: testimonialAssetUrl(t.videoPath) }
            : null,
        }}
      />
    </div>
  );
}
