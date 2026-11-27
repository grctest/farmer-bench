/** Crop catalog. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  assertCanonicalGddUnits,
  loadCropCatalog,
  parseCropCatalog,
} from '../../../src/farmbench/catalog/crops.ts';

const cropCatalogInput = await loadCropCatalog();

// @lat: [[unit-catalog#Catalog unit tests#crop catalog]]
describe('crop catalog', () => {
  test('validates all 17 explicit crop definitions and preserves special cases', () => {
    const catalog = parseCropCatalog(cropCatalogInput);
    expect(catalog.crops).toHaveLength(17);
    expect(catalog.crops.map((crop) => crop.id)).toEqual([
      'alfalfa',
      'barley',
      'canola',
      'corn',
      'corn_early',
      'cover_mix',
      'cut_flowers',
      'dry_bean',
      'oats',
      'potato',
      'pumpkin',
      'sorghum',
      'soybean',
      'sugar_beet',
      'sunflower',
      'sunflower_flowers',
      'winter_wheat',
    ]);
    expect(
      catalog.crops.every((crop) => crop.gdd.upper_c > crop.gdd.base_c),
    ).toBe(true);
    expect(
      catalog.crops.find((crop) => crop.id === 'winter_wheat')?.harvest,
    ).toEqual({
      kind: 'date_range',
      window: {
        start: { month: 7, day: 5 },
        end: { month: 7, day: 20 },
      },
      year_offset: 1,
    });
    expect(
      catalog.crops.find((crop) => crop.id === 'potato')?.planting
        .fs25_reference_seed_rate,
    ).toEqual({ quantity: 3733, unit: 'seed_pieces/ha' });
    expect(
      catalog.crops.find((crop) => crop.id === 'cover_mix')
        ?.nitrogen_credit_lb_ac,
    ).toBe(38);
    expect(
      catalog.crops.every((crop) =>
        Object.values(crop.provenance).every(
          (entry) => entry.source.length > 0 && entry.confidence.length > 0,
        ),
      ),
    ).toBe(true);
  });

  test('rejects missing or additional schema fields', () => {
    const missingField = JSON.parse(
      JSON.stringify(parseCropCatalog(cropCatalogInput)),
    ) as { crops: Array<{ gdd?: unknown }>; schema_version: number };
    const firstMissingFieldCrop = missingField.crops[0];
    if (firstMissingFieldCrop === undefined) {
      throw new Error('Crop catalog fixture unexpectedly has no crops');
    }
    delete firstMissingFieldCrop.gdd;
    expect(() => parseCropCatalog(missingField)).toThrow(/gdd/);

    const extraField = JSON.parse(
      JSON.stringify(parseCropCatalog(cropCatalogInput)),
    ) as { crops: Array<Record<string, unknown>>; schema_version: number };
    const firstCrop = extraField.crops[0];
    if (firstCrop === undefined) {
      throw new Error('Crop catalog fixture unexpectedly has no crops');
    }
    firstCrop['unplanned_field'] = true;
    expect(() => parseCropCatalog(extraField)).toThrow(/additional properties/);
  });

  test('rejects unit-ambiguous GDD rows at load time', () => {
    const ambiguous = JSON.parse(
      JSON.stringify(parseCropCatalog(cropCatalogInput)),
    ) as {
      crops: Array<{ id: string; gdd: Record<string, unknown> }>;
      schema_version: number;
    };
    const corn = ambiguous.crops.find((crop) => crop.id === 'corn');
    if (corn === undefined) throw new Error('missing corn fixture');
    corn.gdd['to_maturity_f_days'] = 2565;
    expect(() => assertCanonicalGddUnits(ambiguous)).toThrow(
      /Ambiguous GDD units.*to_maturity_f_days.*scaling with 1\.8/,
    );
    expect(() => parseCropCatalog(ambiguous)).toThrow(
      /Ambiguous GDD units.*to_maturity_f_days.*scaling with 1\.8/,
    );
  });

  test('rejects duplicate IDs and impossible calendar dates', () => {
    const duplicateId = structuredClone(parseCropCatalog(cropCatalogInput));
    const firstCrop = duplicateId.crops[0];
    const secondCrop = duplicateId.crops[1];
    if (firstCrop === undefined || secondCrop === undefined) {
      throw new Error(
        'Crop catalog fixture unexpectedly has fewer than two crops',
      );
    }
    secondCrop.id = firstCrop.id;
    expect(() => parseCropCatalog(duplicateId)).toThrow(/Duplicate crop ID/);

    const impossibleDate = structuredClone(parseCropCatalog(cropCatalogInput));
    const corn = impossibleDate.crops.find((crop) => crop.id === 'corn');
    if (corn === undefined) {
      throw new Error('Crop catalog fixture is missing field corn');
    }
    corn.planting.window.start = { month: 2, day: 29 };
    expect(() => parseCropCatalog(impossibleDate)).toThrow(
      /Invalid planting window/,
    );

    const reversedPlanting = structuredClone(
      parseCropCatalog(cropCatalogInput),
    );
    const lateCorn = reversedPlanting.crops.find((crop) => crop.id === 'corn');
    if (lateCorn === undefined) {
      throw new Error('Crop catalog fixture is missing field corn');
    }
    lateCorn.planting.window = {
      start: { month: 6, day: 10 },
      end: { month: 4, day: 15 },
    };
    expect(() => parseCropCatalog(reversedPlanting)).toThrow(
      /Invalid planting window/,
    );

    const reversedHarvest = structuredClone(parseCropCatalog(cropCatalogInput));
    const lateHarvestCorn = reversedHarvest.crops.find(
      (crop) => crop.id === 'corn',
    );
    if (lateHarvestCorn === undefined) {
      throw new Error('Crop catalog fixture is missing field corn');
    }
    if (lateHarvestCorn.harvest.kind !== 'date_range') {
      throw new Error('Field corn must have a date-range harvest window');
    }
    lateHarvestCorn.harvest.window = {
      start: { month: 11, day: 10 },
      end: { month: 9, day: 20 },
    };
    expect(() => parseCropCatalog(reversedHarvest)).toThrow(
      /Invalid harvest window/,
    );

    const invalidGddBounds = structuredClone(
      parseCropCatalog(cropCatalogInput),
    );
    const invalidGddCorn = invalidGddBounds.crops.find(
      (crop) => crop.id === 'corn',
    );
    if (invalidGddCorn === undefined) {
      throw new Error('Crop catalog is missing field corn');
    }
    invalidGddCorn.gdd.upper_c = invalidGddCorn.gdd.base_c;
    expect(() => parseCropCatalog(invalidGddBounds)).toThrow(
      /upper temperature must exceed base temperature/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(loadCropCatalog).not.toBeAny();
expectTypeOf(parseCropCatalog).not.toBeAny();
