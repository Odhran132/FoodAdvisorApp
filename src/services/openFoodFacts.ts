/**
 * src/services/openFoodFacts.ts
 *
 * Thin client for the Open Food Facts API.
 * Docs: https://openfoodfacts.github.io/api-documentation/
 */

const BASE_URL = 'https://world.openfoodfacts.org/api/v2';

export type Nutriments = {
  energyKcal100g: number | null;
  proteins100g: number | null;
  carbs100g: number | null;
  sugars100g: number | null;
  fat100g: number | null;
  saturatedFat100g: number | null;
  fiber100g: number | null;
  sodium100g: number | null;
  salt100g: number | null;
};

export type Product = {
  barcode: string;
  name: string;
  brand: string;
  imageUrl: string | null;
  quantity: string | null;
  ingredientsText: string;
  additivesTags: string[];
  nutriScore: string | null;
  novaGroup: number | null;
  nutriments: Nutriments;
};

// The Open Food Facts payload is large and loosely typed upstream;
// we only declare the fields we actually read off it.
type OffProduct = {
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  image_front_url?: string;
  image_url?: string;
  quantity?: string;
  ingredients_text_en?: string;
  ingredients_text?: string;
  additives_tags?: string[];
  nutriscore_grade?: string;
  nova_group?: number;
  nutriments?: Record<string, number>;
};

/**
 * Fetch a product by its barcode (UPC/EAN).
 * Returns a normalized product object, or null if not found.
 */
export async function fetchProductByBarcode(barcode: string): Promise<Product | null> {
  if (!barcode) {
    throw new Error('fetchProductByBarcode: barcode is required');
  }

  const url = `${BASE_URL}/product/${encodeURIComponent(barcode)}.json`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch (networkErr) {
    const message = networkErr instanceof Error ? networkErr.message : String(networkErr);
    throw new Error(`Network error contacting Open Food Facts: ${message}`);
  }

  if (!response.ok) {
    throw new Error(`Open Food Facts API returned status ${response.status}`);
  }

  const data: { status?: number; product?: OffProduct } = await response.json();

  // status === 0 means "product not found" in OFF's API
  if (data.status === 0 || !data.product) {
    return null;
  }

  return normalizeProduct(data.product, barcode);
}

function normalizeProduct(product: OffProduct, barcode: string): Product {
  const nutriments = product.nutriments ?? {};

  return {
    barcode,
    name: product.product_name || product.product_name_en || 'Unknown product',
    brand: product.brands || 'Unknown brand',
    imageUrl: product.image_front_url || product.image_url || null,
    quantity: product.quantity ?? null,
    ingredientsText: product.ingredients_text_en || product.ingredients_text || '',
    additivesTags: product.additives_tags ?? [],
    nutriScore: product.nutriscore_grade ?? null,
    novaGroup: product.nova_group ?? null,
    nutriments: {
      energyKcal100g: nutriments['energy-kcal_100g'] ?? null,
      proteins100g: nutriments['proteins_100g'] ?? null,
      carbs100g: nutriments['carbohydrates_100g'] ?? null,
      sugars100g: nutriments['sugars_100g'] ?? null,
      fat100g: nutriments['fat_100g'] ?? null,
      saturatedFat100g: nutriments['saturated-fat_100g'] ?? null,
      fiber100g: nutriments['fiber_100g'] ?? null,
      sodium100g: nutriments['sodium_100g'] ?? null,
      salt100g: nutriments['salt_100g'] ?? null,
    },
  };
}
