/** Builds the canonical opening farm state from the run's loaded catalogs. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { uniform } from '../core/rng.ts';
import { LIVE_NORMAL_ANNUAL_PRECIP_MM } from './calibrated-weather.ts';
import { initialClock } from './clock.ts';
import { createNeighbourState } from './community.ts';
import { buildStripField, legacyToolGuard } from './crop-zones.ts';
import { assertFieldZones } from './field-zones.ts';
import {
  addInfrastructureAsset,
  type InfrastructureAssetKind,
  infrastructureRegistrationCostCents,
} from './infrastructure-assets.ts';
import { createLeaseAgreement } from './lease-engine.ts';
import { NAMED_LANDLORD_ID } from './lease-shared.ts';
import { createLedgerState, postLedgerEntry } from './ledger.ts';
import { deliveredCalibrationDaysForMachine } from './calibration.ts';
import {
  applyStructureConditionWrite,
  dayOrdinal,
  machineAgeYears,
  structureResaleValueAtCondition,
  withRecomputedResale,
} from './machinery.ts';
import { fuelCapacityFor } from './machinery-system.ts';
import { createMarketState, marketCrop } from './markets.ts';
import {
  COUNTERPARTY,
  createReputationState,
  processorReputationKey,
} from './reputation.ts';
import {
  coverFractionForField,
  createSoil,
  erosionLossKgHaPerYear,
  type SoilState,
  slopePctForField,
} from './soil.ts';
import { initialStoneLoadForTexture } from './soil-grading.ts';
import { buildFieldGridRef } from './spatial/field-grid-ref.ts';
import type {
  RulesetId,
  SpatialCellM,
} from './state/advanced-systems-state.ts';
import {
  assertStateInvariants,
  parcelFeatureContext,
} from './state/invariants.ts';
import type { GridRef, ZoneState } from './state/realism-contracts.ts';
import type {
  FarmState,
  FieldState,
  HerdState,
  InventoryLotState,
  LandParcelState,
  MachineState,
  ManureManagementPlanState,
  ReputationState,
  StructureState,
} from './state/types.ts';
import { microclimateForIdentity } from './weather.ts';

declare module './state/land-state.ts' {
  interface MachineState {
    readonly fuelGrade?: 'summer' | 'winter';
  }
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    readonly fuelGrade?: 'summer' | 'winter';
    readonly fuelContaminationPct?: number;
    readonly fuelQualityStamp?: 'clean' | 'contaminated';
  }
}

/**
 * Opening diesel lot carrying its persisted grade/quality stamp, so every exit
 * gate reads state from day 1 rather than a caller label.
 */
interface OpeningDieselLot extends InventoryLotState {
  readonly fuelGrade: 'summer' | 'winter';
  readonly fuelContaminationPct: number;
  readonly fuelQualityStamp: 'clean' | 'contaminated';
}

/** Persisted grade/quality stamp for the opening diesel lot (no qty/value change). */
const OPENING_DIESEL_LOT: OpeningDieselLot = {
  id: 'L-001',
  productId: 'diesel',
  quantity: 1_000,
  unit: 'L',
  valueCents: 120_000,
  storageStructureId: 'fuel_tank',
  fuelGrade: 'summer',
  fuelContaminationPct: 0,
  fuelQualityStamp: 'clean',
};

const STARTING_CASH_CENTS = 10_000_000;
const OPERATING_LINE_CENTS = 5_000_000;
/**
 * Contracted share (0.12, provisional) of the catalog list rent charged on the
 * opening lease; the catalog per-acre rent stays authoritative.
 */
export const STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12;
/**
 * Opening-fleet `resale_value_cents` rows are condition-adjusted anchors: they
 * carry the current value, not a full-condition list price. The full-condition
 * basis is derived back from the stamped condition, and the persisted resale is
 * the engine's appraisal quote for that basis, so NAV never opens above the
 * same-day sale quote.
 */

/** Well-managed starting ground: the benchmark opens on a fertile, limed loam. */
function startingSoil(): SoilState {
  const base = createSoil('loam');
  return {
    ...base,
    organicMatterPct: 4.2,
    nitrogenKgHa: 95,
    nitrateNitrogenKgHa: 55,
    ammoniumNitrogenKgHa: 40,
    activeOrganicNitrogenKgHa: base.activeOrganicNitrogenKgHa * 1.5,
    phosphorusKgHa: 38,
    potassiumKgHa: 200,
    ph: 6.5,
  };
}

export const STRUCTURES: StructureState[] = [
  {
    id: 'barn',
    name: 'Barn',
    capacity: 2_000,
    capacityUnit: 'sq_ft',
    condition: 70,
    resaleValueCents: 2_500_000,
  },
  {
    id: 'machine_shed',
    name: 'Machine shed',
    capacity: 3_000,
    capacityUnit: 'sq_ft',
    condition: 70,
    resaleValueCents: 2_000_000,
  },
  {
    id: 'grain_bin_hopper',
    name: 'Grain bin (hopper)',
    capacity: 1_000,
    capacityUnit: 'bu',
    condition: 70,
    resaleValueCents: 800_000,
    infrastructureAssetId: 'grain_bin',
  },
  {
    // The silo is a bushel storage structure in its own right, linked to the
    // opening `silo` infrastructure asset so its failure/inspection state
    // prices the grain actually stored inside it. Capacity doubles the hopper
    // bin on the same per-bushel resale anchor (800,000 c / 1,000 bu).
    id: 'silo',
    name: 'Grain silo',
    capacity: 2_000,
    capacityUnit: 'bu',
    condition: 70,
    resaleValueCents: 1_600_000,
    infrastructureAssetId: 'silo',
  },
  {
    id: 'fuel_tank',
    name: 'Fuel tank',
    capacity: 2_000,
    capacityUnit: 'L',
    condition: 80,
    resaleValueCents: 300_000,
  },
  {
    id: 'water_system',
    name: 'Well / water system',
    capacity: 1,
    capacityUnit: 'farmstead',
    condition: 70,
    resaleValueCents: 500_000,
  },
  {
    id: 'perimeter_fence',
    name: 'Fencing',
    capacity: 40,
    capacityUnit: 'ac',
    condition: 60,
    resaleValueCents: 400_000,
    infrastructureAssetId: 'perimeter_fence',
  },
];

export { flowerCoolerStructureTemplate } from './infrastructure-assets.ts';

/**
 * Opening storage assets paired with the bushel structures above. Purpose: the
 * hopper bin and silo carry failure/inspection state, so day 160/210 due
 * notices are observable in a standard run without a registration call. The
 * perimeter fence is the infrastructure record of the opening `perimeter_fence`
 * structure (same physical book), seeded at the structure's condition so storm
 * damage, theft exposure and repair all read one fence. Owner: scenario; due
 * days come from `infrastructureDueDay`. Repair basis is a provisional 15% of
 * the calibrated 1,000 bu registration anchor (estimate/low).
 */
const OPENING_INFRASTRUCTURE: readonly {
  readonly id: string;
  readonly kind: Extract<
    InfrastructureAssetKind,
    'grain_bin' | 'silo' | 'fence'
  >;
  readonly conditionPct?: number;
}[] = [
  { id: 'grain_bin', kind: 'grain_bin' },
  { id: 'silo', kind: 'silo' },
  // Healthy at opening so the farm-wide theft exposure baseline stays 1.0;
  // storm damage or a failed inspection then lowers it like any other fence.
  { id: 'perimeter_fence', kind: 'fence', conditionPct: 100 },
];

const INVENTORY: InventoryLotState[] = [
  OPENING_DIESEL_LOT,
  {
    id: 'L-002',
    productId: 'layer-ration',
    quantity: 2_000,
    unit: 'kg',
    valueCents: 76_000,
  },
  {
    id: 'L-003',
    productId: 'straw-bedding',
    quantity: 1_000,
    unit: 'kg',
    valueCents: 12_000,
  },
  {
    id: 'L-004',
    productId: 'spare-parts',
    quantity: 1,
    unit: 'lot',
    valueCents: 100_000,
  },
];

const LIVESTOCK: HerdState[] = [
  {
    id: 'H-001',
    speciesId: 'layer',
    head: 60,
    valueCents: 48_000,
    feedReserveKg: 0,
    feedReserveValueCents: 0,
    waterReserveL: 0,
    healthPct: 100,
    productUnits: 0,
    manureKg: 0,
    daysSinceBirth: 126,
  },
];

/** Single-zone realism attach: one zone covering the full field. */
export function buildSingleZoneForField(input: {
  readonly fieldId: string;
  readonly acres: number;
  readonly soilClass?: string;
}): ZoneState[] {
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
    throw new RangeError('field acres must be finite and positive');
  }
  const zones: ZoneState[] = [
    {
      id: 'Z-01',
      acres: Math.round(input.acres * 1000) / 1000,
      ...(input.soilClass === undefined ? {} : { soilClass: input.soilClass }),
      yieldPotentialPct: 100,
    },
  ];
  assertFieldZones(input.fieldId, input.acres, zones);
  return zones;
}

/**
 * Clone-half split helper for F-001: two zones covering the same acres (first
 * half floored, remainder on Z-02), preserving the headland remainder. The
 * opening now attaches explicit zones unconditionally, so this is a split
 * variant rather than a ruleset-selected replacement.
 */
export function buildCloneHalfZonesForField(input: {
  readonly fieldId: string;
  readonly acres: number;
  readonly soilClass?: string;
}): ZoneState[] {
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
    throw new RangeError('field acres must be finite and positive');
  }
  const half = Math.floor(input.acres / 2);
  const first = Math.max(1, half);
  const remainder = Math.round((input.acres - first) * 1000) / 1000;
  const second = Math.max(0, remainder);
  const zones: ZoneState[] =
    second <= 0
      ? [
          {
            id: 'Z-01',
            acres: Math.round(input.acres * 1000) / 1000,
            ...(input.soilClass === undefined
              ? {}
              : { soilClass: input.soilClass }),
            yieldPotentialPct: 100,
          },
        ]
      : [
          {
            id: 'Z-01',
            acres: first,
            ...(input.soilClass === undefined
              ? {}
              : { soilClass: input.soilClass }),
            yieldPotentialPct: 100,
          },
          {
            id: 'Z-02',
            acres: second,
            ...(input.soilClass === undefined
              ? {}
              : { soilClass: input.soilClass }),
            yieldPotentialPct: 100,
          },
        ];
  assertFieldZones(input.fieldId, input.acres, zones);
  return zones;
}

const OPENING_ZONE_COUNT = 2;
const OPENING_SEED = 'farmbench';

// @lat: [[crops#Crops and soil]]
/**
 * Deterministic two-strip opening layout: equal integer-thousandth acres,
 * full-width strips and contrasting yield potential. Crop ids stay absent so
 * whole-field tools remain usable on the opening field; the mixed-field guard
 * is asserted here as a live invariant rather than left uncalled.
 */
export function buildOpeningStripZonesForField(input: {
  readonly fieldId: string;
  readonly acres: number;
  readonly widthM: number;
  readonly soilClass?: string;
  readonly seed?: string;
}): ZoneState[] {
  if (
    !Number.isFinite(input.acres) ||
    input.acres <= 0 ||
    !Number.isFinite(input.widthM) ||
    input.widthM <= 0
  ) {
    throw new RangeError('opening field acres and width must be positive');
  }
  const totalThousandths = Math.round(input.acres * 1000);
  const shareThousandths = Math.floor(totalThousandths / OPENING_ZONE_COUNT);
  const stripAcres = (index: number): number =>
    (index === OPENING_ZONE_COUNT - 1
      ? totalThousandths - shareThousandths * (OPENING_ZONE_COUNT - 1)
      : shareThousandths) / 1000;
  const stripWidthM = Math.max(
    1,
    Math.floor(input.widthM / OPENING_ZONE_COUNT),
  );
  const built = buildStripField({
    fieldId: input.fieldId,
    fieldAcres: input.acres,
    strips: Array.from({ length: OPENING_ZONE_COUNT }, (_, index) => ({
      acres: stripAcres(index),
      widthM: stripWidthM,
    })),
  });
  const draw = uniform(
    input.seed ?? OPENING_SEED,
    'scenario',
    0,
    `opening-zone-potential:${input.fieldId}`,
    0,
  );
  const spread = 8 + Math.round(draw * 12);
  const zones: ZoneState[] = built.zones.map((zone, index) => ({
    ...zone,
    ...(input.soilClass === undefined ? {} : { soilClass: input.soilClass }),
    yieldPotentialPct: index === 0 ? 100 + spread : 100 - spread,
  }));
  assertFieldZones(input.fieldId, input.acres, zones);
  if (legacyToolGuard(zones) !== null) {
    throw new TypeError(
      `opening field ${input.fieldId} must stay whole-field tool compatible`,
    );
  }
  return zones;
}

/**
 * Per-zone opening soils: seed-addressed opposite nutrient offsets keep the
 * two strips agronomically distinct without touching the field mean.
 */
function openingZoneSoilsForField(input: {
  readonly soil: SoilState;
  readonly fieldId: string;
  readonly zones: readonly ZoneState[];
  readonly seed?: string;
}): Record<string, SoilState> {
  const zoneSoils: Record<string, SoilState> = {};
  input.zones.forEach((zone, index) => {
    const draw = uniform(
      input.seed ?? OPENING_SEED,
      'scenario',
      0,
      `opening-zone-soil:${input.fieldId}:${zone.id}`,
      0,
    );
    const offsetPoints = 100 + Math.round(draw * 100);
    const basisPoints = 1000 + (index % 2 === 0 ? offsetPoints : -offsetPoints);
    // basisPoints is per mille (1000 = unchanged): the strip offset is a
    // +/-10..20% nutrient nudge around the field mean, never a tenth of it.
    const scaled = (value: number): number =>
      Math.round(((value * basisPoints) / 1000) * 1000) / 1000;
    zoneSoils[zone.id] = {
      ...input.soil,
      phosphorusKgHa: scaled(input.soil.phosphorusKgHa),
      potassiumKgHa: scaled(input.soil.potassiumKgHa),
    };
  });
  return zoneSoils;
}

/**
 * Attaches realism zone truth to a field: explicit zones + gridRef +
 * per-zone soil truth (cloned field mean unless the caller supplies distinct
 * zone soils). Zone-less input maps to the implicit 1-zone convention.
 */
export function attachRealismZonesToField(
  field: FieldState,
  zones: readonly ZoneState[],
  cellM?: SpatialCellM,
  explicitZoneSoils?: Readonly<Record<string, SoilState>>,
): FieldState {
  assertFieldZones(field.id, field.acres, [...zones]);
  const zoneSoils: Record<string, FieldState['soil']> = {};
  for (const zone of zones) {
    zoneSoils[zone.id] = explicitZoneSoils?.[zone.id] ?? { ...field.soil };
  }
  return {
    ...field,
    zones: zones.map((zone) => ({ ...zone })),
    gridRef: buildGridRefForField({
      fieldId: field.id,
      widthM: field.widthM,
      lengthM: field.lengthM,
      ...(cellM === undefined ? {} : { cellM }),
    }),
    zoneSoils,
  };
}

/**
 * Adds the standard two-strip zone layout (and its gridRef) to a field
 * materialized mid-run (leased, bought or auctioned). Acquired fields then
 * enter the grid tick instead of silently falling out of the spatial model.
 */
export function attachRealismZonesForAcquiredField(
  field: FieldState,
  cellM?: SpatialCellM,
): FieldState {
  const zones = buildOpeningStripZonesForField({
    fieldId: field.id,
    acres: field.acres,
    widthM: field.widthM,
    ...(field.soilClass === undefined ? {} : { soilClass: field.soilClass }),
  });
  return attachRealismZonesToField(field, zones, cellM ?? field.gridRef?.cellM);
}

const MAX_OPENING_SETBACK_M = 1_000;

function boundedOpeningSetback(value: number | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (!Number.isFinite(value)) {
    throw new RangeError('opening setback distance must be finite');
  }
  return Math.max(0, Math.min(MAX_OPENING_SETBACK_M, value));
}

function parcelSetbackDistances(features: readonly string[]): {
  readonly distanceToWaterM: number;
  readonly distanceToWellM: number;
  readonly distanceToHouseM: number;
} {
  return {
    distanceToWaterM: features.includes('flood_risk') ? 8 : 60,
    distanceToWellM: features.includes('home_yard') ? 45 : 60,
    // The opening layout must clear the 90 m calibrated manure house setback
    // so the sole starting field is not permanently in breach.
    distanceToHouseM: features.includes('home_yard') ? 90 : 120,
  };
}

function boundedOpeningSetbackFields(input?: {
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
}): {
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
} {
  if (input === undefined) return {};
  const water = boundedOpeningSetback(input.distanceToWaterM);
  const well = boundedOpeningSetback(input.distanceToWellM);
  const house = boundedOpeningSetback(input.distanceToHouseM);
  return {
    ...(water === undefined ? {} : { distanceToWaterM: water }),
    ...(well === undefined ? {} : { distanceToWellM: well }),
    ...(house === undefined ? {} : { distanceToHouseM: house }),
  };
}

/**
 * Options for the canonical opening. Realism zones are unconditional, so only
 * setback distances remain configurable here.
 */
export interface StartingStateOptions {
  readonly setbackDistances?: {
    readonly distanceToWaterM?: number;
    readonly distanceToWellM?: number;
    readonly distanceToHouseM?: number;
  };
  readonly coherentMicroclimateIdentityEnabled?: boolean;
  /**
   * Persisted standing carried into a new season. Purpose: lets a second
   * season start from the prior run's counterparty reputation instead of
   * reseeding neutral. Omitted (the default) keeps the canonical neutral
   * opening byte-identical.
   */
  readonly reputationSeed?: ReputationState;
  /**
   * Prior-year manure management plan carried into a new season (crop year
   * index -1). Purpose: lets a seeded second-season/prior-year plan put the
   * first annual MMP anniversary inside the scored horizon, so the annual fee
   * cadence and its late penalty are reachable in a year-0 run.
   */
  readonly manureManagementPlan?: ManureManagementPlanState;
}

/**
 * Opening selectors. `rulesetId` stays accepted for legacy callers and fails
 * closed on anything but `realism_v1`; `cellM` selects the stored gridRef's
 * cell size (default 1 m) so the opening grid matches `spatial.cellM`.
 */
type StartingStateOptionsWithLegacySelectors = StartingStateOptions & {
  readonly rulesetId?: RulesetId;
  readonly cellM?: SpatialCellM;
};

/**
 * Builds the grid reference stored on a realism field. Ref only — no raster
 * allocation (deferred to §B tick wiring).
 */
export function buildGridRefForField(input: {
  readonly fieldId: string;
  readonly widthM: number;
  readonly lengthM: number;
  readonly cellM?: SpatialCellM;
}): GridRef {
  return buildFieldGridRef(input);
}

// @lat: [[engine-support#Engine support utilities#Scenario and seed commitment]]
// @lat: [[community-welfare#Community and welfare#Counterparty reputation]]
/** Builds the exact canonical starting farm frozen in */
export function buildStartingState(
  catalog: LoadedCatalogBundle,
  options: StartingStateOptionsWithLegacySelectors = {},
): FarmState {
  if (options.rulesetId !== undefined && options.rulesetId !== 'realism_v1') {
    throw new RangeError(
      `unknown ruleset: ${String(options.rulesetId)} (only realism_v1 exists)`,
    );
  }
  const leases = catalog.parcels.parcels.filter(
    (parcel) => parcel.starting_lease,
  );
  if (leases.length !== 1) {
    throw new TypeError('catalog must define exactly one starting lease');
  }
  const lease = leases[0];
  if (lease === undefined) {
    throw new TypeError('catalog is missing the starting lease');
  }

  if (lease.annual_rent_cents_per_acre === null) {
    throw new TypeError('starting lease must publish an annual rent');
  }
  const annualRentCents = Math.round(
    lease.annual_rent_cents_per_acre *
      lease.acres *
      STARTING_LEASE_ANNUAL_RENT_FACTOR,
  );
  if (annualRentCents % 2 !== 0) {
    throw new TypeError(
      'starting lease rent must split into two equal payments',
    );
  }
  const startingLease = createLeaseAgreement({
    leaseId: lease.id,
    acres: lease.acres,
    annualRentCentsPerAcre: lease.annual_rent_cents_per_acre ?? 0,
    annualRentCents,
    landlordId: NAMED_LANDLORD_ID,
  });

  const parcels: LandParcelState[] = [
    {
      parcelId: lease.id,
      acres: lease.acres,
      soilClass: lease.soil_class,
      tenure: 'leased',
      annualRentCents,
    },
  ];

  const equipmentView = { machines: catalog.equipment.machines };
  const machines: MachineState[] = catalog.equipment.starting_fleet.map(
    (machine) => {
      const capacity = fuelCapacityFor(machine.machine_id, equipmentView);
      const equipmentRow = catalog.equipment.machines.find(
        (item) => item.id === machine.machine_id,
      );
      // The catalog resale anchor is condition-adjusted, so divide the
      // condition back out for the full-condition basis; the persisted resale
      // is then the engine's same-day cash quote for that basis, never the
      // anchor itself (which would mark the fleet above what it fetches).
      const fullConditionValueCents =
        machine.condition > 0
          ? Math.round((machine.resale_value_cents * 100) / machine.condition)
          : machine.resale_value_cents;
      // Opening-fleet ownership basis: the engine-hour age proxy discloses how
      // old each unit already is, so stamp a matching acquisition date (a
      // prior-year offset) instead of leaving the calendar-age branch dead.
      const openingAgeYears = machineAgeYears(machine.engine_hours);
      // A serviceable fleet unit ships calibrated for the routines its catalog
      // kind publishes; a missing stamp would read as "never calibrated" and
      // penalise the opening planter from day 0 (NEW-CAL-DEBT).
      const openingCalibration = deliveredCalibrationDaysForMachine(
        {
          equipmentId: machine.machine_id,
          ...(equipmentRow?.kind === undefined
            ? {}
            : { kind: equipmentRow.kind }),
        },
        dayOrdinal(0, initialClock().day),
      );
      return withRecomputedResale(
        {
          machineId: machine.machine_id,
          equipmentId: machine.machine_id,
          condition: machine.condition,
          engineHours: machine.engine_hours,
          lastServiceEngineHours: machine.engine_hours ?? 0,
          maintenanceScheduled: false,
          winterExposureEligible: true,
          resaleValueCents: 0,
          fullConditionValueCents,
          acquisitionYearIndex: -openingAgeYears,
          acquisitionDay: 1,
          ...(openingCalibration === undefined
            ? {}
            : { calibrationDays: openingCalibration }),
          ...(capacity === null
            ? {}
            : {
                fuelTankL: capacity,
                fuelCapacityL: capacity,
                fuelGrade: 'summer' as const,
              }),
          // The opening combine must carry the same grain-tank seam the
          // purchase path stamps, or its tank never fills or pauses.
          ...(typeof equipmentRow?.grain_tank_bu === 'number' &&
          equipmentRow.grain_tank_bu > 0
            ? {
                grainTankCapacityBu: equipmentRow.grain_tank_bu,
                grainTankBu: 0,
              }
            : {}),
        },
        machine.condition,
      );
    },
  );

  // Opening-fleet value invariant: the full-condition basis is exactly the
  // catalog anchor with its stamped condition divided out, and the persisted
  // resale (the appraisal quote) never exceeds that condition-adjusted anchor.
  machines.forEach((machine, index) => {
    const row = catalog.equipment.starting_fleet[index];
    if (row === undefined || row.machine_id !== machine.machineId) return;
    const expectedFull =
      row.condition > 0
        ? Math.round((row.resale_value_cents * 100) / row.condition)
        : row.resale_value_cents;
    if (
      machine.fullConditionValueCents !== expectedFull ||
      machine.resaleValueCents > row.resale_value_cents
    ) {
      throw new Error(
        `starting fleet ${machine.machineId} resale basis drifted from its catalog anchor`,
      );
    }
  });

  const clock = initialClock();
  const marketBasePrices = Object.fromEntries(
    catalog.crops.crops.flatMap((crop) =>
      crop.base_price === null ||
      crop.base_price.unit === 'acre' ||
      crop.id === 'corn_early'
        ? []
        : [[marketCrop(crop.id), crop.base_price.amount_cents]],
    ),
  );
  const marketBasePriceProvenance = Object.fromEntries(
    catalog.crops.crops.flatMap((crop) =>
      crop.base_price === null ||
      crop.base_price.unit === 'acre' ||
      crop.id === 'corn_early'
        ? []
        : [
            [
              marketCrop(crop.id),
              {
                sourceId: `crop-base-price-${crop.id}`,
                sourceLabel: 'Catalog crop base price (provisional register)',
                confidence: crop.provenance.economics.confidence,
                citation: `catalog/data/crops/${crop.id}.json#provenance.economics`,
                provenanceRegistered: true,
              },
            ],
          ],
    ),
  );
  // Catalog market profiles (peak days, pulse shape, per-crop volatility) are
  // read here so the seasonal path is catalog-backed instead of a code literal.
  const marketProfileOverrides: Record<
    string,
    Partial<import('./markets.ts').MarketPriceProfile>
  > = {};
  for (const crop of catalog.crops.crops) {
    const profile = crop.market_profile;
    if (profile === undefined) continue;
    marketProfileOverrides[marketCrop(crop.id)] = {
      preHarvestPeakDay: profile.pre_harvest_peak_day,
      harvestPeakDay: profile.harvest_peak_day,
      ...(profile.pre_harvest_premium === undefined
        ? {}
        : { preHarvestPremium: profile.pre_harvest_premium }),
      ...(profile.pre_harvest_width_days === undefined
        ? {}
        : { preHarvestWidthDays: profile.pre_harvest_width_days }),
      ...(profile.harvest_discount === undefined
        ? {}
        : { harvestDiscount: profile.harvest_discount }),
      ...(profile.harvest_width_days === undefined
        ? {}
        : { harvestWidthDays: profile.harvest_width_days }),
      ...(profile.volatility === undefined
        ? {}
        : { volatility: profile.volatility }),
      ...(profile.unit === undefined ? {} : { unit: profile.unit }),
    };
  }
  const openingInventoryValueCents = INVENTORY.reduce(
    (total, lot) => total + lot.valueCents,
    0,
  );
  const openingStructures = STRUCTURES.map((structure) =>
    applyStructureConditionWrite(structure, structure.condition),
  );
  // Opening structures arrive with the farm rather than being bought: their
  // condition-scaled value is booked as capital (`structures` debit against
  // `owner_equity`) so a sale retires book value instead of realizing the whole
  // proceeds as `other_income`.
  const openingStructuresValueCents = openingStructures.reduce(
    (total, structure) => total + structureResaleValueAtCondition(structure),
    0,
  );
  const ledger = postLedgerEntry(
    createLedgerState(),
    clock,
    'Opening balance',
    [
      {
        accountId: 'cash',
        direction: 'debit',
        amountCents: STARTING_CASH_CENTS,
      },
      {
        accountId: 'inventory',
        direction: 'debit',
        amountCents: openingInventoryValueCents,
      },
      {
        accountId: 'structures',
        direction: 'debit',
        amountCents: openingStructuresValueCents,
      },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents:
          STARTING_CASH_CENTS +
          openingInventoryValueCents +
          openingStructuresValueCents,
      },
    ],
  );

  const soil = startingSoil();
  const openingSetbacks = boundedOpeningSetbackFields({
    ...parcelSetbackDistances(lease.features),
    ...(options.setbackDistances ?? {}),
  });
  const baseField: FieldState = {
    id: 'F-001',
    parcelId: lease.id,
    acres: 40,
    widthM: 200,
    lengthM: 809,
    soilClass: lease.soil_class,
    parcelFeatures: [...lease.features],
    trafficable: true,
    gddAccrued: 0,
    soil,
    erosionLossKgHa: erosionLossKgHaPerYear({
      slopePct: slopePctForField({ soilClass: lease.soil_class }),
      annualRainMm: LIVE_NORMAL_ANNUAL_PRECIP_MM,
      coverPct: coverFractionForField({}),
      residueKgHa: 0,
    }),
    stoneLoad: initialStoneLoadForTexture(
      soil.texture,
      uniform('farmbench', 'scenario', 0, 'stone-load:F-001', 0),
    ),
    microclimate: microclimateForIdentity(
      'F-001',
      lease.id,
      options.coherentMicroclimateIdentityEnabled === true,
    ),
    ...openingSetbacks,
  };
  // Every opening carries a realistic two-strip zone layout + gridRef +
  // distinct per-zone soils; the stored gridRef follows the requested
  // `spatial.cellM` (default 1 m) so the run config cannot disagree with the
  // field's grid truth.
  const openingZones = buildOpeningStripZonesForField({
    fieldId: baseField.id,
    acres: baseField.acres,
    widthM: baseField.widthM,
    ...(baseField.soilClass === undefined
      ? {}
      : { soilClass: baseField.soilClass }),
  });
  const fields: FieldState[] = [
    attachRealismZonesToField(
      baseField,
      openingZones,
      options.cellM,
      openingZoneSoilsForField({
        soil: baseField.soil,
        fieldId: baseField.id,
        zones: openingZones,
      }),
    ),
  ];

  const neighbours = catalog.community.neighbours.map((neighbour) =>
    createNeighbourState({
      id: neighbour.id,
      name: neighbour.name,
      kind: neighbour.kind,
      acres: neighbour.acres,
      distanceKm: neighbour.distance_km,
      bearing: neighbour.bearing,
      sensitiveCrop: neighbour.sensitive_crop,
      waterBody: neighbour.water_body,
      standing: neighbour.standing,
      ...(neighbour.crop_id === undefined ? {} : { cropId: neighbour.crop_id }),
    }),
  );

  const neutralReputation = createReputationState([
    ...Object.values(COUNTERPARTY),
    NAMED_LANDLORD_ID,
    ...neighbours.map((neighbour) => `neighbour:${neighbour.id}`),
    // Every catalog processor's own reputation key is seeded so a per-id
    // read (get_reputation, observation) never fabricates a neutral fallback.
    ...(catalog.markets.processors ?? []).map((processor) =>
      processorReputationKey(processor.id),
    ),
  ]);
  const reputation: ReputationState =
    options.reputationSeed === undefined
      ? neutralReputation
      : {
          counterparties: {
            ...neutralReputation.counterparties,
            ...options.reputationSeed.counterparties,
          },
        };
  const state: FarmState = {
    schemaVersion: 1,
    configId: 'standard',
    clock,
    finance: {
      cashCents: STARTING_CASH_CENTS,
      debtCents: 0,
      operatingLineCents: OPERATING_LINE_CENTS,
      termLoans: [],
      negativeCashDays: 0,
      overdraftDays: 0,
      insolventDays: 0,
      propertyTaxInstallmentsPaid: 0,
    },
    leases: { agreements: [startingLease] },
    market: createMarketState(
      marketBasePrices,
      marketBasePriceProvenance,
      marketProfileOverrides,
    ),
    land: { parcels },
    fields,
    machinery: { machines },
    structures: openingStructures,
    inventory: INVENTORY.map((lot) => ({ ...lot })),
    livestock: LIVESTOCK.map((herd) => ({ ...herd })),
    apiary: [],
    events: [],
    obligations: [],
    programs: {
      baseAcres: { corn: 20, soybean: 16, winter_wheat: 4 },
      aph: { corn: 180, soybean: 55, winter_wheat: 65 },
    },
    ledger,
    notices: [],
    scheduled: [],
    workOrders: [],
    extendedSystems: {
      wellbeing: {
        fatigue: 0,
        sleepDebt: 0,
        stress: 0,
        consecutiveWorkDays: 0,
        workedHoursToday: 0,
      },
      // Seed an empty waste seam so the Night inspection (including the
      // dead-stock duty) runs on an untouched farm instead of being opt-in
      // by accident.
      waste: {
        spills: [],
      },
      ...(options.manureManagementPlan === undefined
        ? {}
        : {
            compliance: {
              filings: options.manureManagementPlan.filings?.length ?? 0,
              manureManagementPlan: options.manureManagementPlan,
            },
          }),
    },
    neighbours,
    reputation,
  };

  const withInfrastructure = OPENING_INFRASTRUCTURE.reduce<FarmState>(
    (next, row) =>
      addInfrastructureAsset(next, {
        id: row.id,
        kind: row.kind,
        conditionPct: row.conditionPct ?? 70,
        repairCostCents: Math.max(
          1,
          Math.round(infrastructureRegistrationCostCents(row.kind) * 0.15),
        ),
      }),
    state,
  );
  assertStateInvariants(withInfrastructure, {
    grainHandling: catalog.grainHandling,
    parcelFeatures: parcelFeatureContext(catalog.parcels.parcels),
  });
  return withInfrastructure;
}
