import { NextResponse, type NextRequest } from "next/server";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand, getB2Bucket, getB2Client, isB2Configured } from "@/lib/storage/b2Client";
import { isTestimonialKey } from "@/lib/testimonials/assets";
import { assetNotFound } from "@/lib/storage/responses";

interface RouteParams {
  params: Promise<{ key: string[] }>;
}

/**
 * Only used where ASSETS_CDN_DOMAIN isn't set (local dev): production
 * serves testimonial files from the Cloudflare assets Worker. Redirects to
 * a short-lived storage link so the bytes never pass through this function.
 */
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const key = `testimonials/${(await params).key.join("/").replace(/^testimonials\//, "")}`;
  if (!isTestimonialKey(key) || !isB2Configured()) return assetNotFound("File not found");

  const url = await getSignedUrl(getB2Client(), new GetObjectCommand({ Bucket: getB2Bucket(), Key: key }), {
    expiresIn: 600,
  });
  return NextResponse.redirect(url, { headers: { "Cache-Control": "private, max-age=300" } });
}
