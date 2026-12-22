import Image from "@/components/ui/app-image";
import Link from "next/link";
import { BookOpen, ArrowRight, Download, Printer, ShieldCheck, Heart } from "lucide-react";

const trustPoints = [
  { label: "Instant\nDownload", icon: Download },
  { label: "Printable\nat Home", icon: Printer },
  { label: "Trusted by\nThousands", icon: ShieldCheck },
  { label: "Made with\nLove", icon: Heart },
] as const;

export function ParentCta() {
  return (
    <section className="py-12 xs:py-14 md:py-20">
      <div className="container-content">
        <div className="relative overflow-hidden rounded-3xl px-6 py-14 text-center xs:px-10 xs:py-16 md:py-20">
          <Image
            src="/images/cta-section-bg.webp"
            alt=""
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-ink-700/20" />

          <div className="relative mx-auto max-w-xl">
            <div className="flex items-center justify-center gap-4">
              <span className="h-px w-10 bg-cream-50/30" aria-hidden="true" />
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-cream-50/40">
                <BookOpen className="h-6 w-6 text-cream-50" aria-hidden="true" />
              </span>
              <span className="h-px w-10 bg-cream-50/30" aria-hidden="true" />
            </div>

            <h2 className="heading-section mt-6 font-semibold text-cream-50">
              Start building your child&apos;s Islamic learning library today.
            </h2>

            <span className="mx-auto mt-4 block h-px w-16 bg-cream-50/25" aria-hidden="true" />

            <p className="mt-4 text-sm text-cream-100/90 xs:text-base">
              Instant downloads, printable at home, and loved by thousands of
              Muslim families.
            </p>

            <Link
              href="/shop"
              className="tap-target mt-7 inline-flex items-center gap-2 rounded-full bg-blossom-500 px-7 py-3.5 text-sm font-semibold text-cream-50 shadow-lifted transition-all duration-200 hover:-translate-y-0.5 hover:bg-blossom-600 xs:text-base"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Explore All Books
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Phones: a 2 x 2 grid. Tablets and up: the row with dividers, as before. */}
          <div className="relative -mx-2 mt-9 grid grid-cols-2 gap-2 xs:-mx-4 xs:gap-2.5 md:mx-auto md:flex md:max-w-none md:flex-wrap md:items-center md:justify-center md:gap-x-8 md:gap-y-4">
            {trustPoints.map(({ label, icon: Icon }, i) => (
              <div key={label} className="flex min-w-0 items-center gap-4">
                {i > 0 && <span className="hidden h-8 w-px bg-cream-50/20 md:block" aria-hidden="true" />}
                <div className="flex h-full w-full min-w-0 items-center gap-2 rounded-2xl bg-ink-700/35 px-2 py-2 backdrop-blur-sm xs:px-2.5 md:h-auto md:w-auto md:gap-2.5 md:rounded-full md:px-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream-50/15 md:h-9 md:w-9">
                    <Icon className="h-4 w-4 text-cream-50" aria-hidden="true" />
                  </span>
                  <span className="whitespace-pre-line text-left text-xs font-medium leading-tight text-cream-100/90 xs:text-[13px] md:text-sm">
                    {label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
