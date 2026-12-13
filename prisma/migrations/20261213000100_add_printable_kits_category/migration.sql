-- "Printable Kits" category (slug printable-kits): products in it use kit
-- wording and the flat page gallery instead of the book look
-- (lib/product-kind.ts). It sits under Activities & Printables.
-- Safe to run when the category was already created in the admin.
INSERT INTO "categories" ("id", "slug", "name", "description", "coverImage", "parentId")
SELECT
  'cat_printable_kits',
  'printable-kits',
  'Printable Kits',
  'Printable activity kits and sticker charts to print at home.',
  '/images/categories/placeholder.svg',
  (SELECT "id" FROM "categories" WHERE "slug" = 'activities-and-printables')
ON CONFLICT ("slug") DO NOTHING;

-- Put the Ramadan Good Deeds Tracker Kit in it, if that product exists.
INSERT INTO "product_categories" ("productId", "categoryId")
SELECT p."id", c."id"
FROM "products" p
CROSS JOIN "categories" c
WHERE p."slug" = 'ramadan-good-deeds-tracker-kit'
  AND c."slug" = 'printable-kits'
ON CONFLICT DO NOTHING;
