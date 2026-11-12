/** Defines input and output product schemas and validates the bundled product catalog. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Static, Type } from '@sinclair/typebox';
import Ajv from 'ajv';

/** TypeBox schema validating the product category section of the catalog. */
export const ProductCategorySchema = Type.Union([
  Type.Literal('fertilizer'),
  Type.Literal('soil_amendment'),
  Type.Literal('fuel'),
  Type.Literal('utility'),
  Type.Literal('bee_supply'),
  Type.Literal('livestock'),
  Type.Literal('seed'),
  Type.Literal('crop_protection'),
  Type.Literal('feed'),
  Type.Literal('bedding'),
  Type.Literal('housing'),
]);

const PriceIndexIdSchema = Type.Union([
  Type.Literal('fertilizer'),
  Type.Literal('chemical'),
  Type.Literal('diesel'),
  Type.Literal('feed'),
]);

const ProvenanceSchema = Type.Object(
  {
    source: Type.String({ minLength: 1 }),
    confidence: Type.Union([
      Type.Literal('low'),
      Type.Literal('medium'),
      Type.Literal('high'),
    ]),
  },
  { additionalProperties: false },
);

const UnpricedRequirementCategorySchema = Type.Union([
  ProductCategorySchema,
  Type.Literal('market_dynamics'),
]);

const UnpricedRequirementSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    category: UnpricedRequirementCategorySchema,
    reason: Type.String({ minLength: 1 }),
    source: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the input price index section of the catalog. */
export const InputPriceIndexSchema = Type.Object(
  {
    id: PriceIndexIdSchema,
    market_stream: Type.Literal('market'),
    correlated_with: Type.Array(
      Type.Union([Type.Literal('energy'), Type.Literal('commodity')]),
      { minItems: 1, uniqueItems: true },
    ),
    relationship: Type.Literal('correlated'),
    qualitative_note: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the input product section of the catalog. */
export const InputProductSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    category: ProductCategorySchema,
    base_price: Type.Object(
      {
        amount_cents: Type.Integer({ minimum: 1 }),
        unit: Type.String({ minLength: 1 }),
      },
      { additionalProperties: false },
    ),
    price_index: Type.Union([PriceIndexIdSchema, Type.Null()]),
    supplier_id: Type.Union([Type.String({ minLength: 1 }), Type.Null()]),
    quote_adjustments: Type.Optional(
      Type.Array(
        Type.Object(
          {
            id: Type.String({ minLength: 1 }),
            amount_cents: Type.Integer(),
            unit: Type.String({ minLength: 1 }),
          },
          { additionalProperties: false },
        ),
      ),
    ),
    notes: Type.Optional(Type.String({ minLength: 1 })),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the input supplier policy section of the catalog. */
export const InputSupplierPolicySchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    product_categories: Type.Array(ProductCategorySchema, {
      minItems: 1,
      uniqueItems: true,
    }),
    delivery: Type.Union([
      Type.Literal('next_morning'),
      Type.Literal('weekly_slot'),
      Type.Literal('unspecified'),
    ]),
    pricing_mode: Type.Union([
      Type.Literal('daily_reference'),
      Type.Literal('seeded_negotiation'),
      Type.Literal('spot_ticker'),
      Type.Literal('fixed_published'),
    ]),
    bulk_discounts: Type.Array(
      Type.Object(
        {
          minimum_units: Type.Integer({ minimum: 1 }),
          discount_basis_points: Type.Integer({
            minimum: 1,
            maximum: 10000,
          }),
        },
        { additionalProperties: false },
      ),
    ),
    strike_exposure: Type.Union([Type.Boolean(), Type.Null()]),
    cash_on_delivery_below_rating: Type.Union([Type.Literal('C'), Type.Null()]),
    price_shock_events: Type.Union([Type.Boolean(), Type.Null()]),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the product category file section of the catalog. */
export const ProductCategoryFileSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    category: ProductCategorySchema,
    products: Type.Array(InputProductSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the product manifest section of the catalog. */
export const ProductManifestSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    product_categories: Type.Array(ProductCategorySchema, {
      minItems: 1,
      uniqueItems: true,
    }),
    price_indices: Type.Array(InputPriceIndexSchema, {
      minItems: 1,
      maxItems: 4,
    }),
    supplier_policies: Type.Array(InputSupplierPolicySchema, {
      minItems: 1,
    }),
    unpriced_requirements: Type.Array(UnpricedRequirementSchema, {
      minItems: 1,
    }),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the product catalog section of the catalog. */
export const ProductCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    price_indices: Type.Array(InputPriceIndexSchema, {
      minItems: 1,
      maxItems: 4,
    }),
    supplier_policies: Type.Array(InputSupplierPolicySchema, {
      minItems: 1,
    }),
    products: Type.Array(InputProductSchema, { minItems: 1 }),
    unpriced_requirements: Type.Array(UnpricedRequirementSchema, {
      minItems: 1,
    }),
  },
  { additionalProperties: false },
);

/** Validated product category record derived from its TypeBox schema. */
export type ProductCategory = Static<typeof ProductCategorySchema>;
/** Validated product category file record derived from its TypeBox schema. */
export type ProductCategoryFile = Static<typeof ProductCategoryFileSchema>;
/** Validated input price index record derived from its TypeBox schema. */
export type InputPriceIndex = Static<typeof InputPriceIndexSchema>;
/** Validated input product record derived from its TypeBox schema. */
export type InputProduct = Static<typeof InputProductSchema>;
/** Validated input supplier policy record derived from its TypeBox schema. */
export type InputSupplierPolicy = Static<typeof InputSupplierPolicySchema>;
/** Validated product manifest record derived from its TypeBox schema. */
export type ProductManifest = Static<typeof ProductManifestSchema>;
/** Validated product catalog record derived from its TypeBox schema. */
export type ProductCatalog = Static<typeof ProductCatalogSchema>;

const validateProductManifestSchema = new Ajv({ allErrors: true }).compile(
  ProductManifestSchema,
);
const validateProductCategoryFileSchema = new Ajv({
  allErrors: true,
}).compile(ProductCategoryFileSchema);
const validateProductCatalogSchema = new Ajv({ allErrors: true }).compile(
  ProductCatalogSchema,
);

/** Loads shared metadata and each populated product category in stable order. */
export async function loadProductCatalog(): Promise<ProductCatalog> {
  const directory = fileURLToPath(new URL('./data/products/', import.meta.url));
  const manifestInput: unknown = await Bun.file(
    join(directory, 'manifest.json'),
  ).json();
  if (!validateProductManifestSchema(manifestInput)) {
    throw new TypeError(
      `Invalid product manifest: ${validationDetails(
        validateProductManifestSchema.errors,
      )}`,
    );
  }
  const manifest = manifestInput as ProductManifest;

  const files: string[] = [];
  for await (const file of new Bun.Glob('*.json').scan({
    cwd: directory,
    onlyFiles: true,
  })) {
    files.push(file);
  }
  const expectedFiles = manifest.product_categories
    .map((category) => `${category}.json`)
    .sort();
  const categoryFiles = files.filter((file) => file !== 'manifest.json').sort();
  if (
    expectedFiles.length !== categoryFiles.length ||
    expectedFiles.some((file, index) => file !== categoryFiles[index])
  ) {
    const missing = expectedFiles.filter(
      (file) => !categoryFiles.includes(file),
    );
    const unexpected = categoryFiles.filter(
      (file) => !expectedFiles.includes(file),
    );
    throw new TypeError(
      `Product category files do not match manifest (missing: ${missing.join(', ') || 'none'}; unexpected: ${unexpected.join(', ') || 'none'})`,
    );
  }

  const products: InputProduct[] = [];
  for (const category of [...manifest.product_categories].sort()) {
    const file = `${category}.json`;
    const input: unknown = await Bun.file(join(directory, file)).json();
    const categoryFile = parseProductCategoryFile(input, category);
    products.push(...categoryFile.products);
  }

  return parseProductCatalog({
    schema_version: manifest.schema_version,
    price_indices: manifest.price_indices,
    supplier_policies: manifest.supplier_policies,
    products,
    unpriced_requirements: manifest.unpriced_requirements,
  });
}

/** Validates one category file and enforces a single category per file. */
export function parseProductCategoryFile(
  value: unknown,
  expectedCategory: ProductCategory,
): ProductCategoryFile {
  if (!validateProductCategoryFileSchema(value)) {
    throw new TypeError(
      `Invalid ${expectedCategory} product file: ${validationDetails(
        validateProductCategoryFileSchema.errors,
      )}`,
    );
  }
  const categoryFile = value as ProductCategoryFile;
  if (categoryFile.category !== expectedCategory) {
    throw new TypeError(
      `Expected product category "${expectedCategory}", received "${categoryFile.category}"`,
    );
  }
  for (const product of categoryFile.products) {
    if (product.category !== expectedCategory) {
      throw new TypeError(
        `Product ${product.id} is in category "${product.category}" instead of "${expectedCategory}"`,
      );
    }
  }
  return categoryFile;
}

/** Rejects invalid product records, duplicate IDs, and missing index links. */
export function parseProductCatalog(value: unknown): ProductCatalog {
  if (!validateProductCatalogSchema(value)) {
    throw new TypeError(
      `Invalid product catalog: ${validationDetails(
        validateProductCatalogSchema.errors,
      )}`,
    );
  }

  const catalog = value as ProductCatalog;
  const indexIds = new Set<string>();
  for (const index of catalog.price_indices) {
    if (indexIds.has(index.id)) {
      throw new TypeError(`Duplicate input price index ID: ${index.id}`);
    }
    indexIds.add(index.id);
  }

  const supplierIds = new Set<string>();
  for (const supplier of catalog.supplier_policies) {
    if (supplierIds.has(supplier.id)) {
      throw new TypeError(`Duplicate supplier policy ID: ${supplier.id}`);
    }
    supplierIds.add(supplier.id);
    let previousMinimumUnits = 0;
    for (const tier of supplier.bulk_discounts) {
      if (tier.minimum_units <= previousMinimumUnits) {
        throw new RangeError(
          `Bulk discount tiers must increase for supplier ${supplier.id}`,
        );
      }
      previousMinimumUnits = tier.minimum_units;
    }
  }

  const requirementIds = new Set<string>();
  for (const requirement of catalog.unpriced_requirements) {
    if (requirementIds.has(requirement.id)) {
      throw new TypeError(
        `Duplicate unpriced input requirement ID: ${requirement.id}`,
      );
    }
    requirementIds.add(requirement.id);
  }

  const productIds = new Set<string>();
  for (const product of catalog.products) {
    if (productIds.has(product.id)) {
      throw new TypeError(`Duplicate input product ID: ${product.id}`);
    }
    productIds.add(product.id);
    if (product.supplier_id !== null && !supplierIds.has(product.supplier_id)) {
      throw new TypeError(
        `Unknown supplier "${product.supplier_id}" for product ${product.id}`,
      );
    }
    if (product.price_index !== null && !indexIds.has(product.price_index)) {
      throw new TypeError(
        `Unknown price index "${product.price_index}" for product ${product.id}`,
      );
    }
  }
  return catalog;
}

/** Formats schema validation errors without dropping their precise paths. */
function validationDetails(
  errors:
    | Array<{
        readonly instancePath: string;
        readonly message?: string;
      }>
    | null
    | undefined,
): string {
  return (
    errors
      ?.map(
        (error) =>
          `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
      )
      .join('; ') ?? 'unknown schema validation error'
  );
}
