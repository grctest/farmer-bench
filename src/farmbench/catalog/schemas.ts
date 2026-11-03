import { type Static, Type } from '@sinclair/typebox';

const SourceSchema = Type.Union([
  Type.Literal('estimate'),
  Type.Literal('fs25_reference'),
  Type.Literal('isu_extension'),
  Type.Literal('usda_nass'),
]);

const ConfidenceSchema = Type.Union([
  Type.Literal('low'),
  Type.Literal('medium'),
  Type.Literal('high'),
]);

const ProvenanceSchema = Type.Object(
  {
    source: SourceSchema,
    confidence: ConfidenceSchema,
  },
  { additionalProperties: false },
);

const CalendarDateSchema = Type.Object(
  {
    month: Type.Integer({ minimum: 1, maximum: 12 }),
    day: Type.Integer({ minimum: 1, maximum: 31 }),
  },
  { additionalProperties: false },
);

const DateWindowSchema = Type.Object(
  {
    start: CalendarDateSchema,
    end: CalendarDateSchema,
  },
  { additionalProperties: false },
);

const CropIdSchema = Type.Union([
  Type.Literal('corn'),
  Type.Literal('corn_early'),
  Type.Literal('soybeans'),
  Type.Literal('winter_wheat'),
  Type.Literal('oats'),
  Type.Literal('sorghum'),
  Type.Literal('sunflowers'),
  Type.Literal('canola'),
  Type.Literal('pumpkins'),
  Type.Literal('dry_beans'),
  Type.Literal('barley_spring'),
  Type.Literal('potatoes'),
  Type.Literal('sugar_beets'),
  Type.Literal('alfalfa'),
  Type.Literal('cover_mix'),
]);

const SeedRateSchema = Type.Object(
  {
    component: Type.Optional(Type.String({ minLength: 1 })),
    quantity: Type.Number({ exclusiveMinimum: 0 }),
    unit: Type.Union([
      Type.Literal('seeds/ac'),
      Type.Literal('lb/ac'),
      Type.Literal('bu/ac'),
    ]),
  },
  { additionalProperties: false },
);

const YieldCeilingSchema = Type.Object(
  {
    quantity: Type.Number({ exclusiveMinimum: 0 }),
    unit: Type.Union([
      Type.Literal('bu/ac'),
      Type.Literal('lb/ac'),
      Type.Literal('cwt/ac'),
      Type.Literal('t/ac'),
    ]),
  },
  { additionalProperties: false },
);

const BasePriceSchema = Type.Object(
  {
    amount_cents: Type.Integer({ minimum: 1 }),
    unit: Type.Union([
      Type.Literal('bu'),
      Type.Literal('lb'),
      Type.Literal('cwt'),
      Type.Literal('t'),
      Type.Literal('acre'),
    ]),
    basis: Type.Union([
      Type.Literal('spot_reference'),
      Type.Literal('feed_bid_reference'),
      Type.Literal('contract_estimate'),
      Type.Literal('cooperative_contract'),
    ]),
  },
  { additionalProperties: false },
);

const HarvestWindowSchema = Type.Union([
  Type.Object(
    {
      kind: Type.Literal('date_range'),
      window: DateWindowSchema,
      year_offset: Type.Integer({ minimum: 0, maximum: 1 }),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      kind: Type.Literal('months'),
      months: Type.Array(Type.Integer({ minimum: 1, maximum: 12 }), {
        minItems: 1,
        uniqueItems: true,
      }),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      kind: Type.Literal('season'),
      season: Type.Union([
        Type.Literal('spring'),
        Type.Literal('summer'),
        Type.Literal('fall'),
        Type.Literal('winter'),
      ]),
    },
    { additionalProperties: false },
  ),
]);

export const CropDefinitionSchema = Type.Object(
  {
    id: CropIdSchema,
    name: Type.String({ minLength: 1 }),
    gdd: Type.Object(
      {
        base_c: Type.Number(),
        to_maturity_c_days: Type.Number({ exclusiveMinimum: 0 }),
        basis: Type.Union([Type.Literal('season'), Type.Literal('per_cut')]),
        vernalization_included: Type.Boolean(),
      },
      { additionalProperties: false },
    ),
    planting: Type.Object(
      {
        window: DateWindowSchema,
        optimal_window: Type.Union([DateWindowSchema, Type.Null()]),
        interseed_allowed: Type.Boolean(),
        seed_rates: Type.Array(SeedRateSchema, { minItems: 1 }),
        typical_final_stand_fraction: Type.Union([
          Type.Number({ minimum: 0, maximum: 1 }),
          Type.Null(),
        ]),
        fs25_reference_seed_rate: Type.Union([
          Type.Object(
            {
              quantity: Type.Number({ exclusiveMinimum: 0 }),
              unit: Type.Union([
                Type.Literal('L/ha'),
                Type.Literal('seed_pieces/ha'),
              ]),
            },
            { additionalProperties: false },
          ),
          Type.Null(),
        ]),
      },
      { additionalProperties: false },
    ),
    harvest: HarvestWindowSchema,
    yield_ceiling: Type.Union([YieldCeilingSchema, Type.Null()]),
    nitrogen_reference_lb_ac: Type.Union([
      Type.Number({ minimum: 0 }),
      Type.Null(),
    ]),
    nitrogen_credit_lb_ac: Type.Union([
      Type.Number({ minimum: 0 }),
      Type.Null(),
    ]),
    base_price: Type.Union([BasePriceSchema, Type.Null()]),
    soil_service_credit_cents_ac: Type.Union([
      Type.Integer({ minimum: 0 }),
      Type.Null(),
    ]),
    water_sensitivity_peak: Type.Union([
      Type.String({ minLength: 1 }),
      Type.Null(),
    ]),
    pollination_effect: Type.Union([
      Type.Literal('strong'),
      Type.Literal('light'),
      Type.Literal('fs25_boosted'),
      Type.Null(),
    ]),
    flags: Type.Array(
      Type.Union([
        Type.Literal('root_crop'),
        Type.Literal('row_crop'),
        Type.Literal('stubble_crop'),
        Type.Literal('pollination_dependent'),
        Type.Literal('storage_sensitive'),
        Type.Literal('straw_yielding'),
      ]),
      { uniqueItems: true },
    ),
    provenance: Type.Object(
      {
        calendar: ProvenanceSchema,
        gdd: ProvenanceSchema,
        seeding: ProvenanceSchema,
        fs25_seed_rate: ProvenanceSchema,
        yield: ProvenanceSchema,
        economics: ProvenanceSchema,
        nitrogen: ProvenanceSchema,
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

export const CropCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    crops: Type.Array(CropDefinitionSchema, { minItems: 15, maxItems: 15 }),
  },
  { additionalProperties: false },
);

export type CropCatalog = Static<typeof CropCatalogSchema>;
export type CropDefinition = Static<typeof CropDefinitionSchema>;
