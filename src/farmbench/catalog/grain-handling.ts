/** Loads crop-specific grain handling profiles for storage and drying estimates. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Static, Type } from '@sinclair/typebox';
import { CROP_IDS, type CropId } from './schemas.ts';
import { sharedAjv } from './validate.ts';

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
    test_weight_lb_per_bu: Type.Union([RangeSchema, Type.Null()]),
    propane_gal_per_bu_per_moisture_point: Type.Union([
      RangeSchema,
      Type.Null(),
    ]),
    handling_notes: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

// @lat: [[catalog-domains#Catalog domains#Operations catalogs]]
/** TypeBox schema validating the grain handling catalog section of the catalog. */
export const GrainHandlingCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    provenance: Type.String({ minLength: 1 }),
    profiles: Type.Array(GrainHandlingProfileSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated grain handling profile record derived from its TypeBox schema. */
export type GrainHandlingProfile = Static<typeof GrainHandlingProfileSchema>;
/** Validated grain handling catalog record derived from its TypeBox schema. */
export type GrainHandlingCatalog = Static<typeof GrainHandlingCatalogSchema>;

const validateGrainHandlingCatalog = sharedAjv.compile<GrainHandlingCatalog>(
  GrainHandlingCatalogSchema,
);

/** Loads the user-supplied provisional harvest-moisture and handling table. */
export async function loadGrainHandlingCatalog(): Promise<GrainHandlingCatalog> {
  const directory = fileURLToPath(new URL('./data/', import.meta.url));
  const value: unknown = await Bun.file(
    join(directory, 'grain-handling.json'),
  ).json();
  return parseGrainHandlingCatalog(value);
}

/** Validates profile IDs and ranges without treating estimates as calibrated facts. */
export function parseGrainHandlingCatalog(
  value: unknown,
): GrainHandlingCatalog {
  if (!validateGrainHandlingCatalog(value)) {
    const details =
      validateGrainHandlingCatalog.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid grain-handling catalog: ${details}`);
  }

  const catalog = value;
  const ids = new Set<CropId>();
  for (const profile of catalog.profiles) {
    if (ids.has(profile.crop_id)) {
      throw new TypeError(
        `Duplicate grain-handling profile for crop ${profile.crop_id}`,
      );
    }
    ids.add(profile.crop_id);
    for (const [label, range] of Object.entries(profile)) {
      if (isNumericRange(range) && range.max < range.min) {
        throw new RangeError(
          `Invalid ${label} range for crop ${profile.crop_id}`,
        );
      }
    }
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
