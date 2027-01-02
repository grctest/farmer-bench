/** Loads crop-specific grain handling profiles for storage and drying estimates. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Static, Type } from '@sinclair/typebox';
import { FarmBenchValidationError } from '../core/errors.ts';
import { CROP_IDS, type CropId } from './schemas.ts';
import { readCatalogJson, validateCatalogValue } from './validate.ts';

const RangeSchema = Type.Object(
  {
    min: Type.Number({ minimum: 0 }),
    max: Type.Number({ minimum: 0 }),
  },
  { additionalProperties: false },
);

const GrainHandlingProfileSchema = Type.Object(
  {
    crop_id: Type.Union(CROP_IDS.map((id) => Type.Literal(id))),
    handling_class: Type.Union([
      Type.Literal('grain'),
      Type.Literal('oilseed'),
      Type.Literal('root'),
      Type.Literal('hay'),
      Type.Literal('produce'),
      Type.Literal('cover_crop'),
      Type.Literal('ornamental'),
    ]),
    moisture_kind: Type.String({ minLength: 1 }),
    typical_harvest_moisture_pct: RangeSchema,
    maturity_moisture_pct: Type.Union([RangeSchema, Type.Null()]),
    field_drydown_rate_pct_per_day: Type.Union([RangeSchema, Type.Null()]),
    field_rewet_pct_per_mm: Type.Union([
      Type.Number({ minimum: 0 }),
      Type.Null(),
    ]),
    ideal_harvest_moisture_pct: Type.Union([RangeSchema, Type.Null()]),
    elevator_drying_gate_pct: Type.Union([
      Type.Number({ minimum: 0, maximum: 100 }),
      Type.Null(),
    ]),
    elevator_severe_moisture_pct: Type.Union([
      Type.Number({ minimum: 0, maximum: 100 }),
      Type.Null(),
    ]),
    elevator_drying_fee_cents_per_bu_per_point: Type.Union([
      RangeSchema,
      Type.Null(),
    ]),
    elevator_shrink_pct_per_moisture_point: Type.Union([
      RangeSchema,
      Type.Null(),
    ]),
    short_term_holding_hours: Type.Union([RangeSchema, Type.Null()]),
    short_term_holding_temperature_c: Type.Union([RangeSchema, Type.Null()]),
    safe_storage_moisture_pct: Type.Union([RangeSchema, Type.Null()]),
    safe_storage_temperature_c: Type.Union([RangeSchema, Type.Null()]),
    safe_storage_relative_humidity_pct: Type.Union([RangeSchema, Type.Null()]),
    /**
     * Structured cure band (e.g. potatoes 13-16 C at 90-95% RH for 10-14
     * days). Optional so non-curing crops keep their existing records.
     */
    cure_temperature_c: Type.Optional(Type.Union([RangeSchema, Type.Null()])),
    cure_relative_humidity_pct: Type.Optional(
      Type.Union([RangeSchema, Type.Null()]),
    ),
    cure_days: Type.Optional(Type.Union([RangeSchema, Type.Null()])),
    test_weight_lb_per_bu: Type.Union([RangeSchema, Type.Null()]),
    propane_gal_per_bu_per_moisture_point: Type.Union([
      RangeSchema,
      Type.Null(),
    ]),
    net_weight_lb_per_unit: Type.Optional(Type.Number({ exclusiveMinimum: 0 })),
    stems_per_unit: Type.Optional(Type.Integer({ minimum: 1 })),
    handling_notes: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

// @lat: [[catalog-domains#Catalog domains#Operations catalogs]]
/** One published per-buyer daily receiving band (bu/day). */
export const ReceivingBandSchema = Type.Object(
  {
    buyer_id: Type.String({ minLength: 1 }),
    receiving_key: Type.String({ minLength: 1 }),
    capacity_bu_per_day: Type.Number({ exclusiveMinimum: 0 }),
  },
  { additionalProperties: false },
);

/**
 * TypeBox schema validating the receiving-band table. Purpose: each ranked
 * buyer owns a distinct receiving band that the booking gate and the elevator
 * matrix read, so a malformed band (duplicate key, non-positive capacity) must
 * fail catalog loading instead of silently producing a bad capacity.
 */
export const ReceivingCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    provenance: Type.String({ minLength: 1 }),
    receiving: Type.Array(ReceivingBandSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated receiving band record. */
export type ReceivingBand = Static<typeof ReceivingBandSchema>;
/** Validated receiving catalog record. */
export type ReceivingCatalog = Static<typeof ReceivingCatalogSchema>;

// @lat: [[catalog-domains#Catalog domains#Operations catalogs]]
/** TypeBox schema validating the grain handling catalog section of the catalog. */
export const GrainHandlingCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    provenance: Type.String({ minLength: 1 }),
    profiles: Type.Array(GrainHandlingProfileSchema, { minItems: 1 }),
    /**
     * Per-buyer receiving bands, loaded from `receiving.json`. Optional so a
     * bare grain-handling table still validates unchanged.
     */
    receiving: Type.Optional(ReceivingCatalogSchema),
  },
  { additionalProperties: false },
);

/** Validated grain handling profile record derived from its TypeBox schema. */
export type GrainHandlingProfile = Static<typeof GrainHandlingProfileSchema>;
/** Validated grain handling catalog record derived from its TypeBox schema. */
export type GrainHandlingCatalog = Static<typeof GrainHandlingCatalogSchema>;

/** Loads the user-supplied provisional harvest-moisture and handling table. */
export async function loadGrainHandlingCatalog(): Promise<GrainHandlingCatalog> {
  const directory = fileURLToPath(new URL('./data/', import.meta.url));
  const value: unknown = await readCatalogJson(
    join(directory, 'grain-handling.json'),
  );
  const profileTable = parseGrainHandlingCatalog(value);
  const receiving = await loadReceivingCatalog();
  return { ...profileTable, receiving };
}

/** Loads and validates the per-buyer receiving bands beside the handling table. */
export async function loadReceivingCatalog(): Promise<ReceivingCatalog> {
  const directory = fileURLToPath(new URL('./data/', import.meta.url));
  const value: unknown = await readCatalogJson(
    join(directory, 'grain-handling', 'receiving.json'),
  );
  return parseReceivingCatalog(value);
}

/** Validates the receiving-band table: unique keys and positive capacities. */
export function parseReceivingCatalog(value: unknown): ReceivingCatalog {
  const catalog = validateCatalogValue<ReceivingCatalog>(
    ReceivingCatalogSchema,
    value,
    'receiving catalog',
  );
  const keys = new Set<string>();
  for (const band of catalog.receiving) {
    if (keys.has(band.receiving_key)) {
      throw new FarmBenchValidationError(
        `Duplicate receiving key ${band.receiving_key}`,
      );
    }
    keys.add(band.receiving_key);
  }
  return catalog;
}

/** Validates profile IDs and ranges without treating estimates as calibrated facts. */
export function parseGrainHandlingCatalog(
  value: unknown,
): GrainHandlingCatalog {
  const catalog = validateCatalogValue<GrainHandlingCatalog>(
    GrainHandlingCatalogSchema,
    value,
    'grain-handling catalog',
  );
  const ids = new Set<CropId>();
  for (const profile of catalog.profiles) {
    if (ids.has(profile.crop_id)) {
      throw new FarmBenchValidationError(
        `Duplicate grain-handling profile for crop ${profile.crop_id}`,
      );
    }
    ids.add(profile.crop_id);
    for (const [label, range] of Object.entries(profile)) {
      if (isNumericRange(range) && range.max < range.min) {
        throw new FarmBenchValidationError(
          `Invalid ${label} range for crop ${profile.crop_id}`,
        );
      }
    }
  }
  if (catalog.receiving !== undefined) {
    parseReceivingCatalog(catalog.receiving);
  }
  return catalog;
}

/** Checks whether a catalog value is a finite numeric range with valid bounds. */
function isNumericRange(
  value: unknown,
): value is { readonly min: number; readonly max: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'min' in value &&
    'max' in value &&
    typeof value.min === 'number' &&
    typeof value.max === 'number'
  );
}
