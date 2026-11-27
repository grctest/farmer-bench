/** Input product catalog. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadProductCatalog,
  parseProductCatalog,
  parseProductCategoryFile,
} from '../../../src/farmbench/catalog/products.ts';

const productCatalogInput = await loadProductCatalog();

// @lat: [[unit-catalog#Catalog unit tests#input product catalog]]
describe('input product catalog', () => {
  test('loads the explicitly priced products and input-index relationships', () => {
    const catalog = parseProductCatalog(productCatalogInput);
    expect(catalog.price_indices.map((index) => index.id)).toEqual([
      'fertilizer',
      'chemical',
      'diesel',
      'feed',
    ]);
    expect(catalog.products).toHaveLength(68);
    for (const [id, amountCents] of [
      ['seed-cut_flowers', 8],
      ['seed-sunflower_flowers', 12],
    ] as const) {
      expect(
        catalog.products.find((product) => product.id === id),
      ).toMatchObject({
        category: 'seed',
        base_price: { amount_cents: amountCents, unit: 'seeds' },
      });
    }
    expect(
      catalog.products.find((product) => product.id === 'honey_extracted'),
    ).toMatchObject({
      name: 'Raw Extracted Honey',
      base_price: { amount_cents: 500, unit: 'lb' },
    });
    expect(
      [...new Set(catalog.products.map((product) => product.category))].sort(),
    ).toEqual([
      'bedding',
      'bee_supply',
      'crop_protection',
      'feed',
      'fertilizer',
      'fuel',
      'housing',
      'livestock',
      'seed',
      'soil_amendment',
      'utility',
    ]);

    const layerRation = catalog.products.find(
      (product) => product.id === 'layer-ration',
    );
    expect(layerRation?.base_price).toEqual({ amount_cents: 38, unit: 'kg' });
    expect(layerRation?.supplier_id).toBe('coop_standard');

    const eggs = catalog.products.find((product) => product.id === 'eggs');
    expect(eggs?.base_price).toEqual({ amount_cents: 320, unit: 'dozen' });

    const nitrogen = catalog.products.find(
      (product) => product.id === 'fertilizer-n',
    );
    expect(nitrogen?.base_price).toEqual({ amount_cents: 55, unit: 'lb' });
    expect(nitrogen?.price_index).toBe('fertilizer');

    const diesel = catalog.products.find((product) => product.id === 'diesel');
    expect(diesel?.base_price).toEqual({ amount_cents: 120, unit: 'L' });
    expect(diesel?.price_index).toBe('diesel');
    expect(diesel?.quote_adjustments).toEqual([
      { id: 'yard-delivery-fee', amount_cents: 15, unit: 'L' },
      { id: 'elevator-pump-surcharge', amount_cents: 20, unit: 'L' },
    ]);
    expect(diesel?.supplier_id).toBe('fuel_terminal');

    const syrup = catalog.products.find(
      (product) => product.id === 'sugar-syrup',
    );
    expect(syrup?.base_price).toEqual({ amount_cents: 120, unit: 'kg' });
    expect(
      catalog.price_indices.find((index) => index.id === 'fertilizer')
        ?.qualitative_note,
    ).toContain('next-spring fertilizer quotes');
    expect(
      catalog.supplier_policies.find(
        (supplier) => supplier.id === 'coop_standard',
      )?.bulk_discounts,
    ).toEqual([
      { minimum_units: 10, discount_basis_points: 400 },
      { minimum_units: 25, discount_basis_points: 700 },
      { minimum_units: 50, discount_basis_points: 1000 },
    ]);
    expect(
      catalog.supplier_policies.find((supplier) => supplier.id === 'feed_mill')
        ?.cash_on_delivery_below_rating,
    ).toBe('C');
    expect(
      catalog.unpriced_requirements.map((requirement) => requirement.id),
    ).toEqual([
      'seed-sku-calibration',
      'daily-price-variation',
      'crop-protection-calibration',
      'feed-sku-prices',
      'bedding-calibration',
      'input-index-coefficients',
    ]);
  });

  test('rejects category files that mix categories or disagree with their file name', async () => {
    const fertilizerFile: unknown = await Bun.file(
      new URL(
        '../../../src/farmbench/catalog/data/products/fertilizer.json',
        import.meta.url,
      ),
    ).json();
    const parsed = parseProductCategoryFile(fertilizerFile, 'fertilizer');
    expect(parsed.products).toHaveLength(3);

    expect(() => parseProductCategoryFile(fertilizerFile, 'fuel')).toThrow(
      /Expected product category "fuel"/,
    );

    const mixedCategory = structuredClone(parsed);
    const firstProduct = mixedCategory.products[0];
    if (firstProduct === undefined) {
      throw new Error(
        'Fertilizer category fixture unexpectedly has no products',
      );
    }
    firstProduct.category = 'fuel';
    expect(() => parseProductCategoryFile(mixedCategory, 'fertilizer')).toThrow(
      /is in category "fuel" instead of "fertilizer"/,
    );
  });

  test('rejects duplicate products, unknown indices, and additional fields', () => {
    const duplicateProduct = structuredClone(productCatalogInput);
    const firstProduct = duplicateProduct.products[0];
    const secondProduct = duplicateProduct.products[1];
    if (firstProduct === undefined || secondProduct === undefined) {
      throw new Error('Product fixture unexpectedly has fewer than two items');
    }
    secondProduct.id = firstProduct.id;
    expect(() => parseProductCatalog(duplicateProduct)).toThrow(
      /Duplicate input product ID/,
    );

    const unknownIndex = structuredClone(productCatalogInput);
    const linkedProduct = unknownIndex.products.find(
      (product) => product.id === 'fertilizer-n',
    );
    if (linkedProduct === undefined) {
      throw new Error('Product fixture is missing nitrogen fertilizer');
    }
    linkedProduct.price_index = 'feed';
    unknownIndex.price_indices = unknownIndex.price_indices.filter(
      (index) => index.id !== 'feed',
    );
    expect(() => parseProductCatalog(unknownIndex)).toThrow(
      /Unknown price index "feed"/,
    );

    const unknownSupplier = structuredClone(productCatalogInput);
    const suppliedProduct = unknownSupplier.products.find(
      (product) => product.id === 'diesel',
    );
    if (suppliedProduct === undefined) {
      throw new Error('Product fixture is missing diesel');
    }
    suppliedProduct.supplier_id = 'unlisted_supplier';
    expect(() => parseProductCatalog(unknownSupplier)).toThrow(
      /Unknown supplier "unlisted_supplier"/,
    );

    const duplicateIndex = structuredClone(productCatalogInput);
    const duplicateIndexRow = duplicateIndex.price_indices[1];
    if (duplicateIndexRow === undefined) {
      throw new Error(
        'Product fixture unexpectedly has fewer than two indices',
      );
    }
    duplicateIndexRow.id = 'fertilizer';
    expect(() => parseProductCatalog(duplicateIndex)).toThrow(
      /Duplicate input price index ID/,
    );

    const invalidBulkTiers = structuredClone(productCatalogInput);
    const cooperative = invalidBulkTiers.supplier_policies.find(
      (supplier) => supplier.id === 'coop_standard',
    );
    if (cooperative === undefined) {
      throw new Error('Product fixture is missing the standard co-op');
    }
    cooperative.bulk_discounts[1] = {
      minimum_units: 9,
      discount_basis_points: 700,
    };
    expect(() => parseProductCatalog(invalidBulkTiers)).toThrow(
      /Bulk discount tiers must increase/,
    );

    const extraField = structuredClone(productCatalogInput);
    const product = extraField.products[0];
    if (product === undefined) {
      throw new Error('Product fixture unexpectedly has no products');
    }
    Object.assign(product, { unplanned_cost: 99 });
    expect(() => parseProductCatalog(extraField)).toThrow(
      /additional properties/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(loadProductCatalog).not.toBeAny();
expectTypeOf(parseProductCatalog).not.toBeAny();
expectTypeOf(parseProductCategoryFile).not.toBeAny();
