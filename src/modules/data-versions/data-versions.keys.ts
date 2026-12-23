export const DATA_VERSION_KEYS = [
  'sellers.mercadona.categories',
  'sellers.mercadona.products',
  'sellers.mercadona.categoryProducts',
  'sellers.carrefour.categories',
  'sellers.carrefour.products',
  'sellers.carrefour.categoryProducts',
  'generic.categories',
  'generic.products',
  'generic.categoryProducts',
  'generic.productMatching',
  'dishes.dishes',
  'dishes.dishProducts',
] as const;

export type DataVersionKey = (typeof DATA_VERSION_KEYS)[number];

export function sellerVersionKey(
  seller: string,
  part: 'categories' | 'products' | 'categoryProducts',
): DataVersionKey {
  return `sellers.${seller}.${part}` as DataVersionKey;
}
