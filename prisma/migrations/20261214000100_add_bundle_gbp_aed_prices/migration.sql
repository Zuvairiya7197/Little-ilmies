-- Fixed bundles get a set price in every store currency, like books.
-- Left empty, the shop works the price out from the bundle's books.
ALTER TABLE "bundles" ADD COLUMN "bundlePriceGbp" INTEGER;
ALTER TABLE "bundles" ADD COLUMN "bundlePriceAed" INTEGER;
