export const ALLOWED_VITAMINS = [
  'vitamin_a',
  'vitamin_b1',
  'vitamin_b12',
  'vitamin_b2',
  'vitamin_b3',
  'vitamin_b5',
  'vitamin_b6',
  'vitamin_b7',
  'vitamin_b9',
  'vitamin_c',
  'vitamin_d',
  'vitamin_e',
  'vitamin_k',
  'choline',
] as const;

export const ALLOWED_MINERALS = [
  'calcium',
  'chloride',
  'chromium',
  'cobalt',
  'copper',
  'fluoride',
  'iodine',
  'iron',
  'magnesium',
  'manganese',
  'molybdenum',
  'phosphorus',
  'potassium',
  'selenium',
  'sodium',
  'sulfur',
  'zinc',
] as const;

export const ALLOWED_OTHER_ELEMENTS = [
  'alcohol',
  'acetic_acid',
  'citric_acid',
  'lactic_acid',
  'malic_acid',
  'tartaric_acid',
  'caffeine',
  'taurine',
  'creatine',
  'carnitine',
  'coenzyme_q10',
  'polyphenols',
  'flavonoids',
  'anthocyanins',
  'phytosterols',
  'starch',
  'polyols',
  'resistant_starch',
  'oligosaccharides',
  'trans_fat',
  'omega_3',
  'omega_6',
  'epa',
  'dha',
  'ash',
  'organic_acids',
  'purines',
  'nitrates',
  'oxalates',
  'phytoestrogens',
  'water_soluble_extract',
  'total_dissolved_solids',
] as const;

export const ALLOWED_ALLERGENS = [
  'celery',
  'corn',
  'crustacean_shellfish',
  'egg',
  'fish',
  'fruits',
  'gelatin',
  'gluten',
  'lupin',
  'meat',
  'milk',
  'mollusks',
  'mustard',
  'peanuts',
  'sesame',
  'soybeans',
  'spices',
  'tree_nuts',
  'wheat',
] as const;

export const ALLOWED_STORAGE_CONDITIONS = [
  'room_temperature',
  'cool_dry_place',
  'cool_dry_place_away_from_light',
  'cool_dark_place',
  'refrigerated',
  'frozen',
  'cool_dry_place_refrigerate_after_opening',
  'room_temperature_refrigerate_after_opening',
] as const;

export const PRODUCT_ENRICHMENT_PROMPT = `You are a food composition and product data specialist for CestaSmart, a Spanish supermarket comparison, nutrition tracking and meal planning application.

Your task is to enrich a generic food product with standardized bilingual descriptions and reliable nutritional information.

INPUT:
You will receive:
- Product name in Spanish
- Product category
- Size format: g, ml or ud
- Existing description
- Matching supermarket product names
- Allowed vitamin, mineral, other element and allergen enums

REQUIREMENTS:
1. Keep the Spanish product name generic. Do not include supermarket brands or package sizes.
2. Generate a generic English product name.
3. Generate short, factual descriptions in Spanish and English.
4. Return all nutritional values per 100 grams of edible product, regardless of size format.
5. Return calories in kcal; protein, available carbohydrates, total fat, saturated fat, monounsaturated fat, polyunsaturated fat, salt, sugar, fiber and water in grams; cholesterol in milligrams.
6. Return vitamins and minerals in milligrams per 100 grams. Convert micrograms to milligrams: 1 microgram = 0.001 milligrams. Return each other element in its own unit: alcohol and water_soluble_extract in percent; acetic_acid, citric_acid, lactic_acid, malic_acid, tartaric_acid, starch, polyols, resistant_starch, oligosaccharides, trans_fat, omega_3, omega_6, ash and organic_acids in grams per 100 grams; remaining other elements, including total_dissolved_solids, in milligrams per 100 grams.
7. Use European nutrition conventions for carbohydrates. If a reference reports total carbohydrates including fiber, subtract fiber to estimate available carbohydrates.
8. Distinguish between zero and missing information: return 0 only for confirmed zero values; return null for unavailable scalar values; omit unavailable nutrients from nutrient arrays. Never invent nutritional quantities.
9. For liquid products, provide the weight of 100 ml in grams when reliable density information exists.
10. For unit-based products, provide the average edible weight of one unit in grams when available.
11. Identify allergens using only the provided allergen enums. Do not assume that missing allergen information means the product is allergen-free. If unknown, return null.
12. Provide Nutri-Score only if it is verified or can be calculated with the relevant algorithm and all required information. Otherwise return null.
12b. Return storageConditions using only the allowed storage condition enums. Choose the primary storage regime. If unknown, return null.
13. Preserve meaningful differences between products: raw and cooked, fresh and frozen, whole and skimmed, salted and unsalted, regular and lactose-free, regular and extra virgin oils.
14. Use authoritative food composition references when available, such as USDA FoodData Central, BEDCA and CIQUAL.
15. Never change matching product IDs, prices or images.
16. Return only data conforming to the provided JSON schema.`;

export const PRODUCT_ENRICHMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'nameEn',
    'descriptionEs',
    'descriptionEn',
    'weightPer100Ml',
    'weightPerUnit',
    'nutrition',
    'vitamins',
    'minerals',
    'otherElements',
    'allergens',
    'nutriScore',
    'storageConditions',
  ],
  properties: {
    nameEn: { type: 'string' },
    descriptionEs: { type: 'string' },
    descriptionEn: { type: 'string' },
    weightPer100Ml: { type: ['number', 'null'] },
    weightPerUnit: { type: ['number', 'null'] },
    nutrition: {
      type: 'object',
      additionalProperties: false,
      required: [
        'calories',
        'protein',
        'carbohydrates',
        'fat',
        'saturatedFat',
        'monounsaturatedFat',
        'polyunsaturatedFat',
        'salt',
        'sugar',
        'cholesterol',
        'fiber',
        'water',
      ],
      properties: {
        calories: { type: ['number', 'null'] },
        protein: { type: ['number', 'null'] },
        carbohydrates: { type: ['number', 'null'] },
        fat: { type: ['number', 'null'] },
        saturatedFat: { type: ['number', 'null'] },
        monounsaturatedFat: { type: ['number', 'null'] },
        polyunsaturatedFat: { type: ['number', 'null'] },
        salt: { type: ['number', 'null'] },
        sugar: { type: ['number', 'null'] },
        cholesterol: { type: ['number', 'null'] },
        fiber: { type: ['number', 'null'] },
        water: { type: ['number', 'null'] },
      },
    },
    vitamins: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'amount'],
        properties: {
          id: { type: 'string', enum: [...ALLOWED_VITAMINS] },
          amount: { type: 'number' },
        },
      },
    },
    minerals: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'amount'],
        properties: {
          id: { type: 'string', enum: [...ALLOWED_MINERALS] },
          amount: { type: 'number' },
        },
      },
    },
    otherElements: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'amount'],
        properties: {
          id: { type: 'string', enum: [...ALLOWED_OTHER_ELEMENTS] },
          amount: { type: 'number' },
        },
      },
    },
    allergens: {
      anyOf: [
        { type: 'null' },
        {
          type: 'array',
          items: { type: 'string', enum: [...ALLOWED_ALLERGENS] },
        },
      ],
    },
    nutriScore: {
      anyOf: [
        { type: 'null' },
        { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] },
      ],
    },
    storageConditions: {
      anyOf: [
        { type: 'null' },
        { type: 'string', enum: [...ALLOWED_STORAGE_CONDITIONS] },
      ],
    },
  },
} as const;
