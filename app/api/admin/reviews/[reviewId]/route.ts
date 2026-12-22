import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/require-admin-api";
import { reviewFeatureSchema, reviewModerationSchema } from "@/lib/validation/review";
import { prisma } from "@/lib/db/prisma";
import { revalidateCatalogPaths } from "@/lib/catalog-revalidation";
import { approveReview, rejectReview, ReviewChangedError } from "@/lib/reviews/moderate-review";

interface RouteParams {
  params: Promise<{ reviewId: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { reviewId } = await params;
  const json = await request.json().catch(() => null);

  // On/off the homepage testimonials, for live reviews only.
  const feature = reviewFeatureSchema.safeParse(json);
  if (feature.success) {
    const updated = await prisma.review.updateMany({
      where: { id: reviewId, status: "APPROVED" },
      data: { featured: feature.data.featured },
    });
    if (updated.count === 0) {
      return NextResponse.json({ error: "Only live reviews can be shown on the homepage." }, { status: 409 });
    }
    revalidateCatalogPaths();
    return NextResponse.json({ id: reviewId });
  }

  const parsed = reviewModerationSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  try {
    if (parsed.data.action === "approve") await approveReview(reviewId, new Date(parsed.data.seenUpdatedAt));
    else await rejectReview(reviewId);
  } catch (error) {
    if (error instanceof ReviewChangedError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({ id: reviewId });
}
