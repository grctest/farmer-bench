/** Centralizes runtime schemas and TypeScript types shared by catalog modules. */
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

/** Canonical crop IDs from 24 §3.2; filenames and registry keys must match. */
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
] as const;

export type CropId = (typeof CROP_IDS)[number];

export const CropIdSchema = Type.Union(CROP_IDS.map((id) => Type.Literal(id)));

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
        upper_c: Type.Number(),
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

const AnimalSourceSchema = ProvenanceSchema;

export const ManureFacilityDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    species_id: Type.String({ minLength: 1 }),
    stage: Type.String({ minLength: 1 }),
    is_cfo: Type.Boolean(),
    design_head_capacity: Type.Integer({ minimum: 0 }),
    au_factor: Type.Number({ minimum: 0 }),
    provenance: AnimalSourceSchema,
  },
  { additionalProperties: false },
);

export const AnimalDefinitionSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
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
  },
  { additionalProperties: false },
);

export const AnimalCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    animals: Type.Array(AnimalDefinitionSchema, { minItems: 1 }),
    manure_facilities: Type.Array(ManureFacilityDefinitionSchema),
  },
  { additionalProperties: false },
);

export type AnimalCatalog = Static<typeof AnimalCatalogSchema>;
export type AnimalDefinition = Static<typeof AnimalDefinitionSchema>;
export type ManureFacilityDefinition = Static<
  typeof ManureFacilityDefinitionSchema
>;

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
    delivery_slots: Type.Array(Type.String({ minLength: 1 })),
    /** Headline price premium over the elevator quote, percent. */
    price_premium_pct: Type.Optional(
      Type.Number({ minimum: -100, maximum: 200 }),
    ),
    /** Daily volume the channel will take, in inventory units. */
    daily_capacity_units: Type.Optional(Type.Number({ exclusiveMinimum: 0 })),
    /** Packing/delivery labour minutes per inventory unit. */
    labour_minutes_per_unit: Type.Optional(Type.Number({ minimum: 0 })),
    /** Certification ID the channel requires, if any. */
    requires_certification: Type.Optional(Type.String({ minLength: 1 })),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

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
    description: Type.String({ minLength: 1 }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

export const CertificationCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    certifications: Type.Array(CertificationDefinitionSchema, {
      minItems: 1,
    }),
  },
  { additionalProperties: false },
);

export type CertificationCatalog = Static<typeof CertificationCatalogSchema>;
export type CertificationDefinition = Static<
  typeof CertificationDefinitionSchema
>;

export const MarketCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    channels: Type.Array(MarketChannelSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

export type MarketCatalog = Static<typeof MarketCatalogSchema>;
export type MarketChannel = Static<typeof MarketChannelSchema>;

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

export type LabourMarketCatalog = Static<typeof LabourMarketSchema>;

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

export type ApiaryCatalog = Static<typeof ApiaryCatalogSchema>;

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

export type FinanceCatalog = Static<typeof FinanceCatalogSchema>;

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
  },
  { additionalProperties: false },
);

export type EventsCatalog = Static<typeof EventsCatalogSchema>;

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

export type DocumentsCatalog = Static<typeof DocumentsCatalogSchema>;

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

export type NeighbourKindId = (typeof NEIGHBOUR_KINDS)[number];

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
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

export type CommunityCatalog = Static<typeof CommunityCatalogSchema>;
export type CommunityNeighbourDefinition = Static<
  typeof CommunityCatalogSchema
>['neighbours'][number];

const SENSOR_KIND_IDS = [
  'soil_moisture',
  'soil_probe',
  'weather_station',
  'yield_monitor',
  'herd_collar',
  'imagery',
] as const;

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
    coverage_acres: Type.Number({ minimum: 0 }),
    supported_crop_ids: Type.Array(CropIdSchema, { uniqueItems: true }),
    provenance: ProvenanceSchema,
  },
  { additionalProperties: false },
);

export const SensorCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    sensors: Type.Array(SensorDefinitionSchema),
  },
  { additionalProperties: false },
);

export type SensorCatalog = Static<typeof SensorCatalogSchema>;
export type SensorDefinition = Static<typeof SensorDefinitionSchema>;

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

export const VarietyCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    varieties: Type.Array(VarietyDefinitionSchema),
  },
  { additionalProperties: false },
);

export type VarietyCatalog = Static<typeof VarietyCatalogSchema>;
export type VarietyDefinition = Static<typeof VarietyDefinitionSchema>;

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

export const WaterCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    sources: Type.Array(WaterSourceDefinitionSchema),
  },
  { additionalProperties: false },
);

export type WaterCatalog = Static<typeof WaterCatalogSchema>;
export type WaterSourceDefinition = Static<typeof WaterSourceDefinitionSchema>;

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

export const LandAuctionCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    auctions: Type.Array(LandAuctionDefinitionSchema),
  },
  { additionalProperties: false },
);

export type LandAuctionCatalog = Static<typeof LandAuctionCatalogSchema>;
export type LandAuctionDefinition = Static<typeof LandAuctionDefinitionSchema>;
