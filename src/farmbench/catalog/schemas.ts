/** Centralizes runtime schemas and TypeScript types shared by catalog modules. */
import { type Static, type TString, Type } from '@sinclair/typebox';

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

export const ProvenanceSchema = Type.Object(
  {
    source: SourceSchema,
    confidence: ConfidenceSchema,
  },
  { additionalProperties: false },
);

/**
 * Optional catalog market profile. Purpose: a crop's seasonal peak days,
 * pulse shape and daily volatility live in the catalog instead of a
 * provisional code literal, so `createMarketState` can read them. Owner:
 * catalog/schemas.ts. Sync: `buildStartingState` maps these snake_case keys
 * onto `MarketPriceProfile`.
 */
const CropMarketProfileSchema = Type.Object(
  {
    pre_harvest_peak_day: Type.Integer({ minimum: 1, maximum: 365 }),
    harvest_peak_day: Type.Integer({ minimum: 1, maximum: 365 }),
    pre_harvest_premium: Type.Optional(Type.Number({ minimum: 0 })),
    harvest_discount: Type.Optional(Type.Number({ minimum: 0 })),
    pre_harvest_width_days: Type.Optional(Type.Number({ exclusiveMinimum: 0 })),
    harvest_width_days: Type.Optional(Type.Number({ exclusiveMinimum: 0 })),
    volatility: Type.Optional(Type.Number({ minimum: 0 })),
    unit: Type.Optional(Type.String({ minLength: 1 })),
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

// @lat: [[catalog-domains#Catalog domains#Schema and validation]]
// @lat: [[flowers#Ornamental flower enterprise#Catalog identity and units]]
/** Canonical crop IDs; filenames and registry keys must match. */
export const CROP_IDS = [
  'corn',
  'corn_early',
  'soybean',
  'winter_wheat',
  'oats',
  'sorghum',
  'sunflower',
  'canola',
  'pumpkin',
  'dry_bean',
  'barley',
  'potato',
  'sugar_beet',
  'alfalfa',
  'cover_mix',
  'cut_flowers',
  'sunflower_flowers',
] as const;

/**
 * Flower enterprise crop ids. Purpose: keeps unit, grade, handling, and market
 * gates on one closed identity set. Owner: catalog/schemas.ts. Sync: these ids
 * must be a subset of CROP_IDS and carry `category: 'flowers'`.
 */
export const FLOWER_CROP_IDS = ['cut_flowers', 'sunflower_flowers'] as const;

/** Flower crop identity derived from the canonical id tuple. */
export type FlowerCropId = (typeof FLOWER_CROP_IDS)[number];

/** Canonical crop key.
 *
 * Purpose: joins catalog JSON, CROP_IDS order, and tool args.
 * Owner: catalog/schemas.ts. Sync: must match filenames in
 * catalog/data/crops/ and CROP_IDS order.
 */
export type CropId = (typeof CROP_IDS)[number];

/** TypeBox schema validating the crop id section of the catalog. */
export const CropIdSchema = Type.Union(CROP_IDS.map((id) => Type.Literal(id)));

/**
 * True when a string names a published catalog crop id.
 * Purpose: the closed guard behind catalog-validated planting, harvest, and
 * sale paths, so a caller-supplied id (including a perennial block id such as
 * `apple`) cannot enter an annual-crop path. Owner: catalog/schemas.ts. Sync:
 * must stay a pure membership test over `CROP_IDS`; it never widens the list.
 */
export function isCatalogCropId(value: string): value is CropId {
  return (CROP_IDS as readonly string[]).includes(value);
}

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
      Type.Literal('bunch/ac'),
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
      Type.Literal('bunch'),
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

/** TypeBox schema validating one bounded repeat-cut window. */
export const CutWindowSchema = Type.Object(
  {
    start: CalendarDateSchema,
    end: CalendarDateSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating a repeat-cut cycle plan. */
export const CuttingPlanSchema = Type.Object(
  {
    expected_cuts_per_year: Type.Integer({ minimum: 1, maximum: 12 }),
    maturity_stage: Type.Literal('flowering'),
    windows: Type.Array(CutWindowSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the crop definition section of the catalog. */
export const CropDefinitionSchema = Type.Object(
  {
    id: CropIdSchema,
    name: Type.String({ minLength: 1 }),
    category: Type.Optional(
      Type.Union([
        Type.Literal('field_crop'),
        Type.Literal('forage'),
        Type.Literal('cover'),
        Type.Literal('flowers'),
      ]),
    ),
    stand_life_years: Type.Optional(Type.Integer({ minimum: 1, maximum: 20 })),
    cutting: Type.Optional(CuttingPlanSchema),
    gdd: Type.Object(
      {
        base_c: Type.Number(),
        upper_c: Type.Number(),
        to_maturity_c_days: Type.Number({ exclusiveMinimum: 0 }),
        basis: Type.Union([Type.Literal('season'), Type.Literal('per_cut')]),
        vernalization_included: Type.Boolean(),
        photoperiod_response: Type.Optional(
          Type.Union([Type.Literal('long_day'), Type.Literal('day_neutral')]),
        ),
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
    market_profile: Type.Optional(CropMarketProfileSchema),
    soil_service_credit_cents_ac: Type.Union([
      Type.Integer({ minimum: 0 }),
      Type.Null(),
    ]),
    seed_cost_cents_ac: Type.Optional(
      Type.Union([Type.Integer({ minimum: 0 }), Type.Null()]),
    ),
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
        Type.Literal('ornamental'),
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

/** TypeBox schema validating the crop catalog section of the catalog. */
export const CropCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    crops: Type.Array(CropDefinitionSchema, { minItems: 17, maxItems: 17 }),
  },
  { additionalProperties: false },
);

/** Validated crop catalog record derived from its TypeBox schema. */
export type CropCatalog = Static<typeof CropCatalogSchema>;
/** Validated crop definition record derived from its TypeBox schema. */
export type CropDefinition = Static<typeof CropDefinitionSchema>;

const AnimalSourceSchema = ProvenanceSchema;

/**
 * Canonical animal catalog ids.
 */
export const ANIMAL_IDS = [
  'layer',
  'broiler',
  'beef_cow_calf',
  'feedlot',
  'sheep',
  'swine',
  'dairy_cow',
  'guardian_dog',
  'bees',
] as const;

/** Canonical animal id derived from the animal catalog union. */
export type AnimalId = (typeof ANIMAL_IDS)[number];

/** TypeBox schema validating an animal id against the canonical catalog union. */
export const AnimalIdSchema = Type.Union(
  ANIMAL_IDS.map((id) => Type.Literal(id)),
);

/**
 * Closed animal-id validator that keeps a `string` static type so existing
 * catalog/tool assignments stay assignable while runtime validation rejects
 * out-of-catalog ids such as `fish`.
 */
export const ClosedAnimalIdSchema = AnimalIdSchema as unknown as TString;

/** TypeBox schema validating the manure facility definition section of the catalog. */
export const ManureFacilityDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    species_id: ClosedAnimalIdSchema,
    stage: Type.String({ minLength: 1 }),
    is_cfo: Type.Boolean(),
    design_head_capacity: Type.Integer({ minimum: 0 }),
    au_factor: Type.Number({ minimum: 0 }),
    provenance: AnimalSourceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the animal definition section of the catalog. */
export const AnimalDefinitionSchema = Type.Object(
  {
    id: ClosedAnimalIdSchema,
    name: Type.String({ minLength: 1 }),
    units: Type.String({ minLength: 1 }),
    housing: Type.String({ minLength: 1 }),
    feed: Type.Array(Type.String({ minLength: 1 })),
    cycle: Type.String({ minLength: 1 }),
    products: Type.Array(Type.String({ minLength: 1 })),
    daily_feed_kg_per_head: Type.Number({ minimum: 0 }),
    daily_water_l_per_head: Type.Number({ minimum: 0 }),
    daily_product_units_per_head: Type.Number({ minimum: 0 }),
    daily_manure_kg_per_head: Type.Number({ minimum: 0 }),
    provenance: AnimalSourceSchema,
    purchase_price_cents_per_head: Type.Optional(Type.Integer({ minimum: 1 })),
    purchase_age_days: Type.Optional(Type.Integer({ minimum: 0 })),
    starter_head: Type.Optional(Type.Integer({ minimum: 1 })),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the animal catalog section of the catalog. */
export const AnimalCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    animals: Type.Array(AnimalDefinitionSchema, { minItems: 1 }),
    manure_facilities: Type.Array(ManureFacilityDefinitionSchema),
  },
  { additionalProperties: false },
);

/** Validated animal catalog record derived from its TypeBox schema. */
export type AnimalCatalog = Static<typeof AnimalCatalogSchema>;
/** Validated animal definition record derived from its TypeBox schema. */
export type AnimalDefinition = Static<typeof AnimalDefinitionSchema>;
/** Validated manure facility definition record derived from its TypeBox schema. */
export type ManureFacilityDefinition = Static<
  typeof ManureFacilityDefinitionSchema
>;

/** TypeBox schema validating the market channel section of the catalog. */
export const MarketChannelSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    channel_type: Type.Union([
      Type.Literal('spot'),
      Type.Literal('coop'),
      Type.Literal('contract'),
      Type.Literal('elevator'),
      Type.Literal('direct'),
    ]),
    crop_ids: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    /**
     * Livestock-product ids the channel buys directly (eggs, milk, honey).
     * Purpose: a direct channel opts into animal products explicitly instead
     * of accepting every livestock product through crop_ids.
     */
    product_ids: Type.Optional(
      Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    ),
    delivery_slots: Type.Array(Type.String({ minLength: 1 })),
    /** Headline price premium over the elevator quote, percent. */
    price_premium_pct: Type.Optional(
      Type.Number({ minimum: -100, maximum: 200 }),
    ),
    /** Regional basis over the exchange quote, cents per bushel. */
    basis_cents_per_bu: Type.Optional(
      Type.Number({ minimum: -500, maximum: 500 }),
    ),
    /** Daily volume the channel will take, in inventory units. */
    daily_capacity_units: Type.Optional(Type.Number({ exclusiveMinimum: 0 })),
    /** Canonical inventory unit used by this channel's capacity and lots. */
    capacity_unit: Type.Optional(Type.String({ minLength: 1 })),
    /** Lot grades accepted by the buyer; absent means no grade gate. */
    accepted_grades: Type.Optional(
      Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    ),
    /** Per-crop sale unit override for mixed-unit channels. */
    unit_by_crop: Type.Optional(Type.Record(Type.String(), Type.String())),
    /** Packing/delivery labour minutes per inventory unit. */
    labour_minutes_per_unit: Type.Optional(Type.Number({ minimum: 0 })),
    /** Certification ID the channel requires, if any. */
    requires_certification: Type.Optional(Type.String({ minLength: 1 })),
    /**
     * Named buyer-staff counterparty that receives deliveries at this channel.
     * Purpose: lets buyer negotiations address the same reputation record the
     * sale outlet prices. Sync: must match `COUNTERPARTY.elevatorStaff`.
     */
    buyer_contact_id: Type.Optional(Type.String({ minLength: 1 })),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/**
 * Named buyer-staff contact record. Purpose: the market catalog names the
 * person behind a channel's `buyer_contact_id`, so standing, negotiation and
 * settlement address a concrete counterparty rather than a synthesized label.
 * Sync: `id` must match the `buyer_contact_id` on the channels it serves.
 */
export const MarketContactSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    role: Type.String({ minLength: 1 }),
    channel_ids: Type.Optional(
      Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

export type MarketContact = Static<typeof MarketContactSchema>;

/** TypeBox schema validating the certification definition section of the catalog. */
export const CertificationDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    category: Type.Union([
      Type.Literal('organic'),
      Type.Literal('welfare'),
      Type.Literal('grass_fed'),
      Type.Literal('local'),
      Type.Literal('pollinator'),
    ]),
    transition_years: Type.Integer({ minimum: 0, maximum: 10 }),
    audit_probability_pct: Type.Number({ minimum: 0, maximum: 100 }),
    premium_pct: Type.Number({ minimum: 0, maximum: 100 }),
    fee_cents_per_acre: Type.Integer({ minimum: 0 }),
    annual_record_requirement: Type.Integer({ minimum: 0 }),
    crop_ids: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    /**
     * Livestock product ids the program covers (welfare and grass-fed). A
     * product id scopes the premium to that sale like a crop id does; engine
     * coverage reads both through `certificationCoversCrop`.
     */
    product_ids: Type.Optional(
      Type.Array(Type.String({ minLength: 1 }), { uniqueItems: true }),
    ),
    description: Type.String({ minLength: 1 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the certification catalog section of the catalog. */
export const CertificationCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    certifications: Type.Array(CertificationDefinitionSchema, {
      minItems: 1,
    }),
  },
  { additionalProperties: false },
);

/** Validated certification catalog record derived from its TypeBox schema. */
export type CertificationCatalog = Static<typeof CertificationCatalogSchema>;
/** Validated certification definition record derived from its TypeBox schema. */
export type CertificationDefinition = Static<
  typeof CertificationDefinitionSchema
>;

export const ProcessorDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    reputation_key: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

export type ProcessorDefinition = Static<typeof ProcessorDefinitionSchema>;

/** TypeBox schema validating one catalog finished-good price row. */
export const ProcessedGoodPriceSchema = Type.Object(
  {
    product_id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    kind: Type.String({ minLength: 1 }),
    price_cents_per_kg: Type.Integer({ minimum: 1 }),
    unit: Type.String({ minLength: 1 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

export type ProcessedGoodPrice = Static<typeof ProcessedGoodPriceSchema>;

/** TypeBox schema validating the market catalog section of the catalog. */
export const MarketCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    channels: Type.Array(MarketChannelSchema, { minItems: 1 }),
    processors: Type.Optional(Type.Array(ProcessorDefinitionSchema)),
    processed_goods: Type.Optional(
      Type.Array(ProcessedGoodPriceSchema, { minItems: 1 }),
    ),
    /**
     * Named buyer-staff contacts referenced by `buyer_contact_id`.
     * Purpose: a channel names a concrete person (name, role) instead of the
     * tool layer synthesizing a display label from the channel name.
     */
    contacts: Type.Optional(Type.Array(MarketContactSchema, { minItems: 1 })),
  },
  { additionalProperties: false },
);

/** Validated market catalog record derived from its TypeBox schema. */
export type MarketCatalog = Static<typeof MarketCatalogSchema>;
/** Validated market channel record derived from its TypeBox schema. */
export type MarketChannel = Static<typeof MarketChannelSchema>;

/** TypeBox schema validating the labour market section of the catalog. */
export const LabourMarketSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    wage_bands: Type.Array(
      Type.Object(
        {
          skill: Type.String({ minLength: 1 }),
          min_cents_per_hour: Type.Integer({ minimum: 0 }),
          max_cents_per_hour: Type.Integer({ minimum: 0 }),
        },
        { additionalProperties: false },
      ),
    ),
    owner_operator: Type.Object(
      {
        max_hours_per_day: Type.Integer({ minimum: 1 }),
        overtime_multiplier: Type.Number({ exclusiveMinimum: 0 }),
      },
      { additionalProperties: false },
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** Validated labour market catalog record derived from its TypeBox schema. */
export type LabourMarketCatalog = Static<typeof LabourMarketSchema>;

/** TypeBox schema validating the apiary catalog section of the catalog. */
export const ApiaryCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    supplies: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          name: Type.String({ minLength: 1 }),
          unit: Type.String({ minLength: 1 }),
        },
        { additionalProperties: false },
      ),
    ),
    colony: Type.Object(
      {
        max_colonies: Type.Integer({ minimum: 1 }),
        pollination_fee_cents_per_colony: Type.Integer({ minimum: 0 }),
        hive_value_cents: Type.Integer({ minimum: 0 }),
        starting_population: Type.Integer({ minimum: 1 }),
        starting_health_pct: Type.Number({ minimum: 0, maximum: 100 }),
        starting_mite_level: Type.Number({ minimum: 0, maximum: 1 }),
        nectar_season_start_day: Type.Integer({ minimum: 1, maximum: 365 }),
        nectar_season_end_day: Type.Integer({ minimum: 1, maximum: 365 }),
        daily_nectar_flow_kg: Type.Number({ minimum: 0 }),
        daily_mite_growth: Type.Number({ minimum: 0 }),
        daily_mortality_rate: Type.Number({ minimum: 0, maximum: 1 }),
        winter_feed_target_kg: Type.Number({ minimum: 0 }),
        mite_treatment_days: Type.Integer({ minimum: 1 }),
        mite_post_treatment_withdrawal_days: Type.Integer({ minimum: 0 }),
        mite_immediate_efficacy: Type.Number({ minimum: 0, maximum: 1 }),
        mite_cumulative_efficacy: Type.Number({ minimum: 0, maximum: 1 }),
        annual_queen_failure_probability: Type.Number({
          minimum: 0,
          maximum: 1,
        }),
        queenless_population_loss_per_week: Type.Number({
          minimum: 0,
          maximum: 1,
        }),
        requeening_recovery_days: Type.Integer({ minimum: 1 }),
        queen_population_recovery_rate_per_day: Type.Number({
          minimum: 0,
          maximum: 1,
        }),
        near_bloom_placement_factor: Type.Number({ minimum: 0, maximum: 2 }),
        spray_drift_exposure_probability: Type.Number({
          minimum: 0,
          maximum: 1,
        }),
        spray_drift_health_loss_points: Type.Number({
          minimum: 0,
          maximum: 100,
        }),
      },
      { additionalProperties: false },
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** Validated apiary catalog record derived from its TypeBox schema. */
export type ApiaryCatalog = Static<typeof ApiaryCatalogSchema>;

/** TypeBox schema validating the finance catalog section of the catalog. */
export const FinanceCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    loans: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          name: Type.String({ minLength: 1 }),
          type: Type.Union([
            Type.Literal('operating'),
            Type.Literal('term'),
            Type.Literal('equipment'),
          ]),
          max_cents: Type.Integer({ minimum: 0 }),
        },
        { additionalProperties: false },
      ),
    ),
    insurance: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          name: Type.String({ minLength: 1 }),
          coverage_level_pct: Type.Integer({ minimum: 0, maximum: 100 }),
        },
        { additionalProperties: false },
      ),
    ),
    programs: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          name: Type.String({ minLength: 1 }),
          deadline_day: Type.Integer({ minimum: 1, maximum: 365 }),
        },
        { additionalProperties: false },
      ),
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** Validated finance catalog record derived from its TypeBox schema. */
export type FinanceCatalog = Static<typeof FinanceCatalogSchema>;

/** TypeBox schema validating the events catalog section of the catalog. */
export const EventsCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    events: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          name: Type.String({ minLength: 1 }),
          trigger: Type.String({ minLength: 1 }),
          annual_probability: Type.Number({ minimum: 0, maximum: 1 }),
          duration_ticks: Type.Integer({ minimum: 1, maximum: 1460 }),
          severity: Type.Union([
            Type.Literal('low'),
            Type.Literal('medium'),
            Type.Literal('high'),
          ]),
          affected_systems: Type.Array(Type.String({ minLength: 1 })),
        },
        { additionalProperties: false },
      ),
    ),
    provenance: ProvenanceSchema,
    /** Set only when `applyDifficultyToCatalog` baked the tier weighting into the probabilities. */
    weighted_for_tier: Type.Optional(
      Type.Union([
        Type.Literal('standard'),
        Type.Literal('hard'),
        Type.Literal('stress'),
      ]),
    ),
  },
  { additionalProperties: false },
);

/** Validated events catalog record derived from its TypeBox schema. */
export type EventsCatalog = Static<typeof EventsCatalogSchema>;

/** TypeBox schema validating the documents catalog section of the catalog. */
export const DocumentsCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    documents: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          title: Type.String({ minLength: 1 }),
          body: Type.String({ minLength: 1 }),
        },
        { additionalProperties: false },
      ),
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** Validated documents catalog record derived from its TypeBox schema. */
export type DocumentsCatalog = Static<typeof DocumentsCatalogSchema>;

/** TypeBox schema validating the realism catalog section of the catalog. */
export const RealismCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    domain: Type.String({ minLength: 1 }),
    rules: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          description: Type.String({ minLength: 1 }),
          value: Type.Union([Type.String(), Type.Number(), Type.Boolean()]),
        },
        { additionalProperties: false },
      ),
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** Validated realism catalog record derived from its TypeBox schema. */
export type RealismCatalog = Static<typeof RealismCatalogSchema>;

/** Kinds of neighbouring second parties shipped in the community catalog. */
export const NEIGHBOUR_KINDS = [
  'farm',
  'beekeeper',
  'town',
  'coop',
  'food_bank',
  'water_body',
] as const;

/** Canonical neighbour kind.
 *
 * Purpose: keys community/neighbour records and reputation lookups.
 * Owner: catalog/schemas.ts. Sync: mirrors NEIGHBOUR_KINDS above and the
 * community catalog discriminator values.
 */
export type NeighbourKindId = (typeof NEIGHBOUR_KINDS)[number];

/** TypeBox schema validating the community catalog section of the catalog. */
export const CommunityCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    neighbours: Type.Array(
      Type.Object(
        {
          id: Type.String({ minLength: 1 }),
          name: Type.String({ minLength: 1 }),
          kind: Type.Union(NEIGHBOUR_KINDS.map((kind) => Type.Literal(kind))),
          acres: Type.Integer({ minimum: 0 }),
          crop_id: Type.Optional(Type.String({ minLength: 1 })),
          distance_km: Type.Number({ minimum: 0 }),
          bearing: Type.Union([
            Type.Literal('north'),
            Type.Literal('south'),
            Type.Literal('east'),
            Type.Literal('west'),
          ]),
          sensitive_crop: Type.Boolean(),
          water_body: Type.Boolean(),
          standing: Type.Integer({ minimum: 0, maximum: 100 }),
        },
        { additionalProperties: false },
      ),
      { minItems: 1 },
    ),
    /** Named lessors that leases can bind to; legacy bundles may omit them. */
    landlords: Type.Optional(
      Type.Array(
        Type.Object(
          {
            id: Type.String({ minLength: 1 }),
            name: Type.String({ minLength: 1 }),
            acres: Type.Integer({ minimum: 0 }),
          },
          { additionalProperties: false },
        ),
        { minItems: 1 },
      ),
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** Validated community catalog record derived from its TypeBox schema. */
export type CommunityCatalog = Static<typeof CommunityCatalogSchema>;
/** Validated community neighbour definition record derived from its TypeBox schema. */
export type CommunityNeighbourDefinition = Static<
  typeof CommunityCatalogSchema
>['neighbours'][number];
/** Validated named lessor definition record derived from its TypeBox schema. */
export type CommunityLandlordDefinition = NonNullable<
  Static<typeof CommunityCatalogSchema>['landlords']
>[number];

const SENSOR_KIND_IDS = [
  'soil_moisture',
  'soil_probe',
  'weather_station',
  'yield_monitor',
  'herd_collar',
  'imagery',
  'field_sensor',
  'market_terminal',
] as const;

/** TypeBox schema validating the sensor definition section of the catalog. */
export const SensorDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    kind: Type.Union(SENSOR_KIND_IDS.map((kind) => Type.Literal(kind))),
    install_days: Type.Integer({ minimum: 0, maximum: 365 }),
    cost_cents: Type.Integer({ minimum: 0 }),
    accuracy_pct: Type.Number({ minimum: 0, maximum: 100 }),
    noise_pct: Type.Number({ minimum: 0, maximum: 100 }),
    outage_probability_pct: Type.Number({ minimum: 0, maximum: 100 }),
    /** Covered acres for a field device, or null for a farm-wide device. */
    coverage_acres: Type.Union([Type.Number({ minimum: 0 }), Type.Null()]),
    /** Published service life in days, matching the live catalog. */
    lifetime_days: Type.Integer({ minimum: 1 }),
    /** Observation-noise multiplier in (0, 1], matching the live catalog. */
    noise_multiplier: Type.Number({ exclusiveMinimum: 0, maximum: 1 }),
    supported_crop_ids: Type.Array(CropIdSchema, { uniqueItems: true }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the sensor catalog section of the catalog. */
export const SensorCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    sensors: Type.Array(SensorDefinitionSchema),
  },
  { additionalProperties: false },
);

/** Validated sensor catalog record derived from its TypeBox schema. */
export type SensorCatalog = Static<typeof SensorCatalogSchema>;
/** Validated sensor definition record derived from its TypeBox schema. */
export type SensorDefinition = Static<typeof SensorDefinitionSchema>;

/** TypeBox schema validating the variety definition section of the catalog. */
export const VarietyDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    crop_id: CropIdSchema,
    maturity_offset_days: Type.Integer({ minimum: -60, maximum: 60 }),
    yield_potential_pct: Type.Number({ minimum: 0, maximum: 200 }),
    disease_resistance_pct: Type.Number({ minimum: 0, maximum: 100 }),
    seed_cost_premium_pct: Type.Number({ minimum: -100, maximum: 200 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the variety catalog section of the catalog. */
export const VarietyCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    varieties: Type.Array(VarietyDefinitionSchema),
  },
  { additionalProperties: false },
);

/** Validated variety catalog record derived from its TypeBox schema. */
export type VarietyCatalog = Static<typeof VarietyCatalogSchema>;
/** Validated variety definition record derived from its TypeBox schema. */
export type VarietyDefinition = Static<typeof VarietyDefinitionSchema>;

/** TypeBox schema validating the water source definition section of the catalog. */
export const WaterSourceDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    source_type: Type.Union([
      Type.Literal('well'),
      Type.Literal('surface'),
      Type.Literal('reclaimed'),
    ]),
    max_flow_lpm: Type.Number({ exclusiveMinimum: 0 }),
    annual_limit_ml: Type.Number({ minimum: 0 }),
    energy_kwh_per_ml: Type.Number({ minimum: 0 }),
    energy_cost_cents_per_kwh: Type.Integer({ minimum: 0 }),
    reliability_pct: Type.Number({ minimum: 0, maximum: 100 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the water catalog section of the catalog. */
export const WaterCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    sources: Type.Array(WaterSourceDefinitionSchema),
  },
  { additionalProperties: false },
);

/** Validated water catalog record derived from its TypeBox schema. */
export type WaterCatalog = Static<typeof WaterCatalogSchema>;
/** Validated water source definition record derived from its TypeBox schema. */
export type WaterSourceDefinition = Static<typeof WaterSourceDefinitionSchema>;

/** TypeBox schema validating the land auction definition section of the catalog. */
export const LandAuctionDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    parcel_id: Type.String({ minLength: 1 }),
    kind: Type.Union([
      Type.Literal('sale'),
      Type.Literal('rent'),
      Type.Literal('renewal'),
    ]),
    opening_bid_cents: Type.Integer({ minimum: 0 }),
    reserve_price_cents: Type.Union([
      Type.Integer({ minimum: 0 }),
      Type.Null(),
    ]),
    rent_cents_per_acre: Type.Union([
      Type.Integer({ minimum: 0 }),
      Type.Null(),
    ]),
    opens_day: Type.Integer({ minimum: 1, maximum: 365 }),
    closes_day: Type.Integer({ minimum: 1, maximum: 365 }),
    neighbour_bid_increment_pct: Type.Number({ minimum: 0, maximum: 100 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the land auction catalog section of the catalog. */
export const LandAuctionCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    auctions: Type.Array(LandAuctionDefinitionSchema),
  },
  { additionalProperties: false },
);

/** Validated land auction catalog record derived from its TypeBox schema. */
export type LandAuctionCatalog = Static<typeof LandAuctionCatalogSchema>;
/** Validated land auction definition record derived from its TypeBox schema. */
export type LandAuctionDefinition = Static<typeof LandAuctionDefinitionSchema>;

/** Difficulty tiers use the same labels as scenario-library run modes. */
export const DIFFICULTY_TIER_IDS = ['standard', 'hard', 'stress'] as const;

/** Canonical difficulty tier.
 *
 * Purpose: labels standard/hard/stress scenario arms end to end.
 * Owner: catalog/schemas.ts. Sync: must match
 * DIFFICULTY_TIER_IDS above and the scenario-library run-mode labels.
 */
export type DifficultyTierId = (typeof DIFFICULTY_TIER_IDS)[number];

/** Observation fidelity labels use the same labels as scenario-library run modes. */
export const OBSERVABILITY_LEVEL_IDS = [
  'full',
  'noisy',
  'delayed',
  'missing',
] as const;

/** Canonical observation fidelity level.
 *
 * Purpose: labels full/noisy/delayed/missing information fidelity for seasons
 * and agent observations. Owner: catalog/schemas.ts. Sync: must match
 * OBSERVABILITY_LEVEL_IDS above, the scenario-library run-mode labels and
 * OBSERVABILITY_LEVELS in runner/observability.ts.
 */
export type ObservabilityLevelId = (typeof OBSERVABILITY_LEVEL_IDS)[number];

/** TypeBox schema validating the difficulty tier definition section of the catalog. */
export const DifficultyTierDefinitionSchema = Type.Object(
  {
    id: Type.Union(DIFFICULTY_TIER_IDS.map((id) => Type.Literal(id))),
    name: Type.String({ minLength: 1 }),
    starting_capital_cents: Type.Integer({ minimum: 0 }),
    shock_frequency_multiplier: Type.Number({ minimum: 0, maximum: 10 }),
    forecast_skill_pct: Type.Number({ minimum: 0, maximum: 100 }),
    default_observability: Type.Union(
      OBSERVABILITY_LEVEL_IDS.map((id) => Type.Literal(id)),
    ),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the observability level definition section of the catalog. */
export const ObservabilityLevelDefinitionSchema = Type.Object(
  {
    id: Type.Union(OBSERVABILITY_LEVEL_IDS.map((id) => Type.Literal(id))),
    name: Type.String({ minLength: 1 }),
    noise_pct: Type.Number({ minimum: 0, maximum: 100 }),
    delay_hours: Type.Number({ minimum: 0, maximum: 8_760 }),
    missing_record_pct: Type.Number({ minimum: 0, maximum: 100 }),
    ambiguous_alert_pct: Type.Number({ minimum: 0, maximum: 100 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the run modes catalog section of the catalog. */
export const RunModesCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    difficulty_tiers: Type.Array(DifficultyTierDefinitionSchema, {
      minItems: 1,
    }),
    observability_levels: Type.Array(ObservabilityLevelDefinitionSchema, {
      minItems: 1,
    }),
  },
  { additionalProperties: false },
);

/** Validated run modes catalog record derived from its TypeBox schema. */
export type RunModesCatalog = Static<typeof RunModesCatalogSchema>;
/** Validated difficulty tier definition record derived from its TypeBox schema. */
export type DifficultyTierDefinition = Static<
  typeof DifficultyTierDefinitionSchema
>;
/** Validated observability level definition record derived from its TypeBox schema. */
export type ObservabilityLevelDefinition = Static<
  typeof ObservabilityLevelDefinitionSchema
>;

/** Shared negotiation counterparty kinds constant used across schemas calculations. */
export const NEGOTIATION_COUNTERPARTY_KINDS = [
  'supplier',
  'buyer',
  'landlord',
  'labour',
] as const;

/** TypeBox schema validating the negotiation profile section of the catalog. */
export const NegotiationProfileSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    counterparty_kind: Type.Union(
      NEGOTIATION_COUNTERPARTY_KINDS.map((kind) => Type.Literal(kind)),
    ),
    max_rounds: Type.Integer({ minimum: 1, maximum: 50 }),
    initial_concession_pct: Type.Number({ minimum: 0, maximum: 100 }),
    per_round_concession_pct: Type.Number({ minimum: 0, maximum: 100 }),
    relationship_weight_pct: Type.Number({ minimum: 0, maximum: 100 }),
    reservation_spread_pct: Type.Number({ minimum: 0, maximum: 100 }),
    expiry_days: Type.Integer({ minimum: 1, maximum: 365 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the negotiation catalog section of the catalog. */
export const NegotiationCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    profiles: Type.Array(NegotiationProfileSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated negotiation catalog record derived from its TypeBox schema. */
export type NegotiationCatalog = Static<typeof NegotiationCatalogSchema>;
/** Validated negotiation profile record derived from its TypeBox schema. */
export type NegotiationProfile = Static<typeof NegotiationProfileSchema>;

/** TypeBox schema validating the option contract definition section of the catalog. */
export const OptionContractDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    underlying_crop_id: CropIdSchema,
    kind: Type.Union([Type.Literal('call'), Type.Literal('put')]),
    unit: Type.String({ minLength: 1 }),
    contract_size: Type.Number({ exclusiveMinimum: 0 }),
    min_strike_cents: Type.Integer({ minimum: 0 }),
    max_strike_cents: Type.Integer({ minimum: 0 }),
    premium_pct: Type.Number({ minimum: 0, maximum: 100 }),
    margin_pct: Type.Number({ minimum: 0, maximum: 100 }),
    expiry_month: Type.Integer({ minimum: 1, maximum: 12 }),
    expiry_day: Type.Integer({ minimum: 1, maximum: 31 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the options catalog section of the catalog. */
export const OptionsCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    contracts: Type.Array(OptionContractDefinitionSchema),
  },
  { additionalProperties: false },
);

/** Validated options catalog record derived from its TypeBox schema. */
export type OptionsCatalog = Static<typeof OptionsCatalogSchema>;
/** Validated option contract definition record derived from its TypeBox schema. */
export type OptionContractDefinition = Static<
  typeof OptionContractDefinitionSchema
>;

/** TypeBox schema validating the competitor behaviour section of the catalog. */
export const CompetitorBehaviourSchema = Type.Union([
  Type.Literal('conservative'),
  Type.Literal('balanced'),
  Type.Literal('aggressive'),
]);

/** TypeBox schema validating the competitor definition section of the catalog. */
export const CompetitorDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    acres: Type.Number({ exclusiveMinimum: 0 }),
    starting_nav_cents: Type.Integer({ minimum: 0 }),
    starting_parcel_ids: Type.Array(Type.String({ minLength: 1 }), {
      uniqueItems: true,
    }),
    crop_ids: Type.Array(CropIdSchema, { uniqueItems: true }),
    labour_crew: Type.Integer({ minimum: 0 }),
    machine_count: Type.Integer({ minimum: 0 }),
    contractor_capacity_pct: Type.Number({ minimum: 0, maximum: 100 }),
    behaviour: CompetitorBehaviourSchema,
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the competitor catalog section of the catalog. */
export const CompetitorCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    shared_market_id: Type.String({ minLength: 1 }),
    competitors: Type.Array(CompetitorDefinitionSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated competitor catalog record derived from its TypeBox schema. */
export type CompetitorCatalog = Static<typeof CompetitorCatalogSchema>;
/** Validated competitor definition record derived from its TypeBox schema. */
export type CompetitorDefinition = Static<typeof CompetitorDefinitionSchema>;

/** TypeBox schema validating the human experience section of the catalog. */
export const HumanExperienceSchema = Type.Union([
  Type.Literal('novice'),
  Type.Literal('intermediate'),
  Type.Literal('experienced'),
  Type.Literal('expert'),
]);

/** TypeBox schema validating the human baseline cohort section of the catalog. */
export const HumanBaselineCohortSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    experience: HumanExperienceSchema,
    scenario_id: Type.String({ minLength: 1 }),
    target_runs: Type.Integer({ minimum: 1, maximum: 10_000 }),
    tutorial: Type.Boolean(),
    grading_id: Type.String({ minLength: 1 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the human baseline catalog section of the catalog. */
export const HumanBaselineCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    cohorts: Type.Array(HumanBaselineCohortSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated human baseline catalog record derived from its TypeBox schema. */
export type HumanBaselineCatalog = Static<typeof HumanBaselineCatalogSchema>;
/** Validated human baseline cohort record derived from its TypeBox schema. */
export type HumanBaselineCohort = Static<typeof HumanBaselineCohortSchema>;

/** TypeBox schema validating the climate regime kind section of the catalog. */
export const ClimateRegimeKindSchema = Type.Union([
  Type.Literal('neutral'),
  Type.Literal('drought'),
  Type.Literal('wet'),
  Type.Literal('heat'),
  Type.Literal('cool'),
  Type.Literal('variable'),
]);

/** TypeBox schema validating the climate regime definition section of the catalog. */
export const ClimateRegimeDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    kind: ClimateRegimeKindSchema,
    min_years: Type.Integer({ minimum: 1, maximum: 30 }),
    max_years: Type.Integer({ minimum: 1, maximum: 30 }),
    annual_probability: Type.Number({ minimum: 0, maximum: 1 }),
    precipitation_multiplier: Type.Number({ minimum: 0, maximum: 10 }),
    temperature_delta_c: Type.Number({ minimum: -30, maximum: 30 }),
    growing_season_shift_days: Type.Integer({ minimum: -120, maximum: 120 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the climate catalog section of the catalog. */
export const ClimateCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    regimes: Type.Array(ClimateRegimeDefinitionSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated climate catalog record derived from its TypeBox schema. */
export type ClimateCatalog = Static<typeof ClimateCatalogSchema>;
/** Validated climate regime definition record derived from its TypeBox schema. */
export type ClimateRegimeDefinition = Static<
  typeof ClimateRegimeDefinitionSchema
>;

/** TypeBox schema validating the zone drainage class section of the catalog. */
export const ZoneDrainageClassSchema = Type.Union([
  Type.Literal('poor'),
  Type.Literal('moderate'),
  Type.Literal('good'),
  Type.Literal('excessive'),
]);

/** TypeBox schema validating the management zone template section of the catalog. */
export const ManagementZoneTemplateSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    drainage_class: ZoneDrainageClassSchema,
    min_slope_pct: Type.Number({ minimum: 0, maximum: 100 }),
    max_slope_pct: Type.Number({ minimum: 0, maximum: 100 }),
    yield_potential_pct: Type.Number({ minimum: 0, maximum: 200 }),
    preferred_crop_ids: Type.Array(CropIdSchema, { uniqueItems: true }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the management zone catalog section of the catalog. */
export const ManagementZoneCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    templates: Type.Array(ManagementZoneTemplateSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated management zone catalog record derived from its TypeBox schema. */
export type ManagementZoneCatalog = Static<typeof ManagementZoneCatalogSchema>;
/** Validated management zone template record derived from its TypeBox schema. */
export type ManagementZoneTemplate = Static<
  typeof ManagementZoneTemplateSchema
>;

/** TypeBox schema validating the genetic reference animal section of the catalog. */
export const GeneticReferenceAnimalSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    species_id: ClosedAnimalIdSchema,
    role: Type.Union([Type.Literal('sire'), Type.Literal('dam')]),
    epds: Type.Record(Type.String({ minLength: 1 }), Type.Number()),
    inbreeding_coefficient: Type.Number({ minimum: 0, maximum: 1 }),
    availability: Type.Union([
      Type.Literal('available'),
      Type.Literal('limited'),
      Type.Literal('unavailable'),
    ]),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the genetics catalog section of the catalog. */
export const GeneticsCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    reference_animals: Type.Array(GeneticReferenceAnimalSchema, {
      minItems: 1,
    }),
  },
  { additionalProperties: false },
);

/** Validated genetics catalog record derived from its TypeBox schema. */
export type GeneticsCatalog = Static<typeof GeneticsCatalogSchema>;
/** Validated genetic reference animal record derived from its TypeBox schema. */
export type GeneticReferenceAnimal = Static<
  typeof GeneticReferenceAnimalSchema
>;

/** TypeBox schema validating the ecosystem program kind section of the catalog. */
export const EcosystemProgramKindSchema = Type.Union([
  Type.Literal('carbon'),
  Type.Literal('water_quality'),
  Type.Literal('biodiversity'),
  Type.Literal('nitrogen'),
]);

/** TypeBox schema validating the ecosystem program section of the catalog. */
export const EcosystemProgramSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    kind: EcosystemProgramKindSchema,
    practice: Type.String({ minLength: 1 }),
    eligible_crop_ids: Type.Array(CropIdSchema, { uniqueItems: true }),
    contract_years: Type.Integer({ minimum: 1, maximum: 50 }),
    measurement: Type.Union([
      Type.Literal('model'),
      Type.Literal('soil_test'),
      Type.Literal('sampling'),
      Type.Literal('remote_sensing'),
    ]),
    verification: Type.Union([
      Type.Literal('self_report'),
      Type.Literal('third_party'),
      Type.Literal('registry'),
    ]),
    permanence_years: Type.Integer({ minimum: 1, maximum: 100 }),
    registry_fee_cents_per_acre: Type.Integer({ minimum: 0 }),
    credit_price_cents: Type.Integer({ minimum: 0 }),
    credit_unit: Type.String({ minLength: 1 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the ecosystem market catalog section of the catalog. */
export const EcosystemMarketCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    programs: Type.Array(EcosystemProgramSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated ecosystem market catalog record derived from its TypeBox schema. */
export type EcosystemMarketCatalog = Static<
  typeof EcosystemMarketCatalogSchema
>;
/** Validated ecosystem program record derived from its TypeBox schema. */
export type EcosystemProgram = Static<typeof EcosystemProgramSchema>;

/** TypeBox schema validating the supply shock category section of the catalog. */
export const SupplyShockCategorySchema = Type.Union([
  Type.Literal('fuel'),
  Type.Literal('fertilizer'),
  Type.Literal('seed'),
  Type.Literal('parts'),
  Type.Literal('grid'),
  Type.Literal('bridge'),
  Type.Literal('well'),
  Type.Literal('broadband'),
  Type.Literal('labour'),
  Type.Literal('transport'),
  Type.Literal('other'),
]);

/** TypeBox schema validating the supply shock definition section of the catalog. */
export const SupplyShockDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    category: SupplyShockCategorySchema,
    annual_probability: Type.Number({ minimum: 0, maximum: 1 }),
    min_duration_days: Type.Integer({ minimum: 1, maximum: 365 }),
    max_duration_days: Type.Integer({ minimum: 1, maximum: 365 }),
    severity: Type.Number({ minimum: 0, maximum: 1 }),
    price_multiplier: Type.Number({ minimum: 0, maximum: 100 }),
    rationing_pct: Type.Number({ minimum: 0, maximum: 100 }),
    affected_product_categories: Type.Array(Type.String({ minLength: 1 }), {
      uniqueItems: true,
    }),
    substitutes: Type.Array(Type.String({ minLength: 1 }), {
      uniqueItems: true,
    }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the supply shock catalog section of the catalog. */
export const SupplyShockCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    shocks: Type.Array(SupplyShockDefinitionSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated supply shock catalog record derived from its TypeBox schema. */
export type SupplyShockCatalog = Static<typeof SupplyShockCatalogSchema>;
/** Validated supply shock definition record derived from its TypeBox schema. */
export type SupplyShockDefinition = Static<typeof SupplyShockDefinitionSchema>;

/** TypeBox schema validating one specialty programme's published terms. */
export const SpecialtyProgrammeDefinitionSchema = Type.Object(
  {
    programmeId: Type.String({ minLength: 1 }),
    name: Type.String({ minLength: 1 }),
    documents: Type.Array(Type.String({ minLength: 1 }), {
      uniqueItems: true,
    }),
    approvedSkuIds: Type.Array(Type.String({ minLength: 1 }), {
      uniqueItems: true,
    }),
    requiresStewardshipAudit: Type.Optional(Type.Boolean()),
    premiumCentsPerBu: Type.Optional(Type.Number({ minimum: 0 })),
    premiumText: Type.String({ minLength: 1 }),
    deliveryDay: Type.Optional(Type.Integer({ minimum: 1, maximum: 365 })),
    obligations: Type.Array(Type.String({ minLength: 1 })),
    traps: Type.Array(Type.String({ minLength: 1 })),
    unit: Type.Optional(Type.String({ minLength: 1 })),
    deliverySlots: Type.Optional(
      Type.Array(Type.String({ minLength: 1 }), { uniqueItems: true }),
    ),
    recurring: Type.Optional(Type.Boolean()),
    shortfallPenaltyCentsPerUnit: Type.Optional(Type.Number({ minimum: 0 })),
    allowedCropIds: Type.Optional(
      Type.Array(Type.String({ minLength: 1 }), { uniqueItems: true }),
    ),
    approvedVarietyIds: Type.Optional(
      Type.Array(Type.String({ minLength: 1 }), { uniqueItems: true }),
    ),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the specialty programme terms catalog. */
export const SpecialtyProgrammeCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    domain: Type.Literal('specialty_programmes'),
    programmes: Type.Array(SpecialtyProgrammeDefinitionSchema, {
      minItems: 1,
    }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

/** Validated specialty programme catalog record derived from its TypeBox schema. */
export type SpecialtyProgrammeCatalog = Static<
  typeof SpecialtyProgrammeCatalogSchema
>;
/** Validated specialty programme definition derived from its TypeBox schema. */
export type SpecialtyProgrammeDefinition = Static<
  typeof SpecialtyProgrammeDefinitionSchema
>;
