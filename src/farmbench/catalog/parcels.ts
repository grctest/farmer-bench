/** Defines and validates land parcel, soil-class, and parcel-feature catalog data. */
import { type Static, Type } from '@sinclair/typebox';
import { validateCatalogValue } from './validate.ts';

const SoilClassSchema = Type.Union([
  Type.Literal('A+'),
  Type.Literal('A'),
  Type.Literal('B+'),
  Type.Literal('B'),
  Type.Literal('C'),
]);

const SoilTextureSchema = Type.Union([
  Type.Literal('sand'),
  Type.Literal('sandy_loam'),
  Type.Literal('loam'),
  Type.Literal('silt_loam'),
  Type.Literal('clay_loam'),
  Type.Literal('clay'),
]);

const ParcelFeatureSchema = Type.Union([
  Type.Literal('home_yard'),
  Type.Literal('shed'),
  Type.Literal('hopper'),
  Type.Literal('flood_risk'),
  Type.Literal('irrigation_pivot'),
  Type.Literal('program_eligible'),
  Type.Literal('erodible'),
]);

const ProvenanceSchema = Type.Object(
  {
    source: Type.Union([
      Type.Literal('estimate'),
      Type.Literal('fs25_reference'),
      Type.Literal('isu_extension'),
      Type.Literal('usda_nass'),
    ]),
    confidence: Type.Union([
      Type.Literal('low'),
      Type.Literal('medium'),
      Type.Literal('high'),
    ]),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the parcel section of the catalog. */
export const ParcelSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    acres: Type.Number({ exclusiveMinimum: 0 }),
    soil_class: SoilClassSchema,
    /** Optional explicit texture so soil class and texture vary independently. */
    soil_texture: Type.Optional(SoilTextureSchema),
    features: Type.Array(ParcelFeatureSchema, { uniqueItems: true }),
    starting_lease: Type.Boolean(),
    annual_rent_cents_per_acre: Type.Union([
      Type.Integer({ minimum: 1 }),
      Type.Null(),
    ]),
    purchase_price_cents_per_acre: Type.Union([
      Type.Integer({ minimum: 1 }),
      Type.Null(),
    ]),
    /** Parcel-local buyout quote for the starting lease, when it can be bought out. */
    buyout_price_cents_per_acre: Type.Optional(
      Type.Union([Type.Integer({ minimum: 1 }), Type.Null()]),
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the parcel catalog section of the catalog. */
export const ParcelCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    listing_policy: Type.Object(
      {
        weekly_additions: Type.Integer({ minimum: 0 }),
      },
      { additionalProperties: false },
    ),
    parcels: Type.Array(ParcelSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated parcel record derived from its TypeBox schema. */
export type Parcel = Static<typeof ParcelSchema>;
/** Validated parcel catalog record derived from its TypeBox schema. */
export type ParcelCatalog = Static<typeof ParcelCatalogSchema>;

// @lat: [[catalog-loaders#Catalog loaders#Chains, parcels, and zones]]
/** Canonical leased acres on the starting farm. */
export const STARTING_LEASED_ACRES = 40;

/** Canonical soil classes permitted on parcel records. */
export const SOIL_CLASSES: ReadonlySet<string> = new Set([
  'A+',
  'A',
  'B+',
  'B',
  'C',
]);

/** Sums parcel acres, optionally filtered to the starting lease. */
export function totalParcelAcres(
  catalog: ParcelCatalog,
  startingLeaseOnly = false,
): number {
  return catalog.parcels
    .filter((parcel) => !startingLeaseOnly || parcel.starting_lease)
    .reduce((total, parcel) => total + parcel.acres, 0);
}

/** Loads the base parcel listings shipped with the benchmark. */
export async function loadParcelCatalog(): Promise<ParcelCatalog> {
  const input: unknown = await Bun.file(
    new URL('./data/parcels.json', import.meta.url),
  ).json();
  return parseParcelCatalog(input);
}

/** Validates parcel records, unique IDs, and the canonical starting lease. */
export function parseParcelCatalog(value: unknown): ParcelCatalog {
  const catalog = validateCatalogValue<ParcelCatalog>(
    ParcelCatalogSchema,
    value,
    'parcel catalog',
  );
  const ids = new Set<string>();
  let startingAcres = 0;
  let startingParcels = 0;
  for (const [index, parcel] of catalog.parcels.entries()) {
    if (ids.has(parcel.id)) {
      throw new TypeError(`Duplicate parcel ID: ${parcel.id}`);
    }
    ids.add(parcel.id);
    if (parcel.starting_lease) {
      startingParcels += 1;
      startingAcres += parcel.acres;
      if (parcel.annual_rent_cents_per_acre === null) {
        throw new TypeError(
          `parcels.parcels[${index}].annual_rent_cents_per_acre is required for the starting lease`,
        );
      }
    }
    if (
      parcel.annual_rent_cents_per_acre === null &&
      parcel.purchase_price_cents_per_acre === null
    ) {
      throw new TypeError(
        `parcels.parcels[${index}] must publish a rent or purchase price`,
      );
    }
  }

  if (startingParcels === 0) {
    throw new TypeError('parcels must include a starting lease');
  }
  if (startingAcres !== STARTING_LEASED_ACRES) {
    throw new TypeError(
      `starting lease acres must equal ${STARTING_LEASED_ACRES}, received ${startingAcres}`,
    );
  }
  return catalog;
}
