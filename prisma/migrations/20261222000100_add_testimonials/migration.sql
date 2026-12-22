-- Testimonials (Amazon, gifted copies, WhatsApp, other messages) with
-- photos/video, for the homepage and /reviews; and a homepage flag for
-- approved on-site reviews.
CREATE TYPE "TestimonialSource" AS ENUM ('AMAZON', 'GIFTED', 'WHATSAPP', 'CUSTOMER');

ALTER TABLE "reviews" ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "testimonials" (
    "id" TEXT NOT NULL,
    "source" "TestimonialSource" NOT NULL,
    "authorName" TEXT NOT NULL,
    "authorDetail" TEXT,
    "rating" INTEGER,
    "title" TEXT,
    "body" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "productId" TEXT,
    "imagePaths" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "videoPath" TEXT,
    "videoPosterPath" TEXT,
    "youtubeId" TEXT,
    "givenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "featured" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "testimonials_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "testimonials_isPublished_featured_idx" ON "testimonials"("isPublished", "featured");
CREATE INDEX "testimonials_productId_idx" ON "testimonials"("productId");

ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;
