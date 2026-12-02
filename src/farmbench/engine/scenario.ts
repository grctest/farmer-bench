/** Builds the canonical opening farm state from the run's loaded catalogs. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { uniform } from '../core/rng.ts';
import { initialClock } from './clock.ts';
import { createNeighbourState } from './community.ts';
import { buildStripField, legacyToolGuard } from './crop-zones.ts';
import { assertFieldZones } from './field-zones.ts';
import { FLOWER_SALE_UNIT } from './flower-contract.ts';
import {
  addInfrastructureAsset,
  FLOWER_COOLER_BUILD_SPEC,
  type InfrastructureAssetKind,
  infrastructureRegistrationCostCents,
} from './infrastructure-assets.ts';
import { createLeaseAgreement } from './lease-engine.ts';
import { NAMED_LANDLORD_ID } from './lease-shared.ts';
import { createLedgerState, postLedgerEntry } from './ledger.ts';
import { applyStructureConditionWrite } from './machinery.ts';
import { fuelCapacityFor } from './machinery-system.ts';
import { createMarketState, marketCrop } from './markets.ts';
import { createOwnerLifecycle } from './owner-lifecycle.ts';
import { COUNTERPARTY, createReputationState } from './reputation.ts';
import { createSoil, type SoilState } from './soil.ts';
import { initialStoneLoadForTexture } from './soil-grading.ts';
import { gridGeometryFor } from './spatial/grid.ts';
import type {
  RulesetId,
  SpatialCellM,
} from './state/advanced-systems-state.ts';
import { assertStateInvariants } from './state/invariants.ts';
import type { GridRef, ZoneState } from './state/realism-contracts.ts';
import type {
  FarmState,
  FieldState,
  HerdState,
  InventoryLotState,
  LandParcelState,
  MachineState,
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
 * Opening diesel lot carrying its persisted grade/quality stamp. Purpose: the
 * lot-side fuel grade/contamination/quality truth lives on L-001 from day 1
 * (quantity/value unchanged) so every exit gate reads state, never a caller
 * label. Owner: engine/scenario; Sync: the `declare module` above merges the
 * stamp into `InventoryLotState` when the module graph is stable; the local
 * extension below keeps the literal valid regardless.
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
const HOUSEHOLD_DRAW_CENTS_PER_MONTH = 0;
/**
 * Contracted-share of the catalog list rent charged on the opening lease.
 * Purpose: makes the previously implicit 0.12 multiplier a published,
 * inspectable factor rather than a magic number in `buildStartingState`.
 * Owner: engine/scenario; provisional (estimate/low) until a calibrated
 * contracted-vs-list rent ratio replaces it (M2-14/M2-20).
 * Sync: the catalog per-acre list rent stays authoritative; this factor only
 * scales the annual contracted total and must keep the two-installment split
 * integral.
 */
export const STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12;
/**
 * Opening-fleet `resale_value_cents` rows are already condition-adjusted
 * anchors: they carry the current value, not a full-condition list price. The
 * full-condition basis is derived back from the stamped condition so resale
 * quotes and NAV start from the published anchor.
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

const STRUCTURES: StructureState[] = [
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
  },
];

export function flowerCoolerStructureTemplate(
  id: string = FLOWER_COOLER_BUILD_SPEC.id,
): StructureState {
  return {
    id,
    name: FLOWER_COOLER_BUILD_SPEC.name,
    capacity: FLOWER_COOLER_BUILD_SPEC.capacityBunches,
    capacityUnit: FLOWER_SALE_UNIT,
    condition: 100,
    resaleValueCents: FLOWER_COOLER_BUILD_SPEC.fullResaleValueCents,
    fullResaleValueCents: FLOWER_COOLER_BUILD_SPEC.fullResaleValueCents,
    bunchCapacity: FLOWER_COOLER_BUILD_SPEC.capacityBunches,
    holdingTempC: FLOWER_COOLER_BUILD_SPEC.holdingTempC,
    holdingRhPct: FLOWER_COOLER_BUILD_SPEC.holdingRhPct,
    infrastructureAssetId: `${id}_asset`,
  };
}

/**
 * Opening storage assets paired with the bushel structures above. Purpose: the
 * hopper bin and silo carry failure/inspection state, so day 160/210 due
 * notices are observable in a standard run without a registration call.
 * Owner: scenario; due days come from `infrastructureDueDay`. Repair basis is a
 * provisional 15% of the calibrated 1,000 bu registration anchor (estimate/low).
 */
const OPENING_INFRASTRUCTURE: readonly {
  readonly id: string;
  readonly kind: Extract<InfrastructureAssetKind, 'grain_bin' | 'silo'>;
}[] = [
  { id: 'grain_bin', kind: 'grain_bin' },
  { id: 'silo', kind: 'silo' },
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
    const scaled = (value: number): number =>
      Math.round((Math.round(value * 1000) * basisPoints) / 10_000) / 1000;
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
    distanceToHouseM: features.includes('home_yard') ? 25 : 60,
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
}

/**
 * Legacy selector keys stay accepted so existing callers keep compiling, but
 * they no longer select anything: every opening carries realism zones and the
 * stored gridRef uses the default 1 m cell size.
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
  const cellM = input.cellM ?? 1;
  if (cellM !== 1 && cellM !== 5 && cellM !== 10) {
    throw new RangeError('grid cellM must be one of 1, 5, 10.');
  }
  if (
    !Number.isFinite(input.widthM) ||
    input.widthM <= 0 ||
    !Number.isFinite(input.lengthM) ||
    input.lengthM <= 0
  ) {
    throw new RangeError('field dimensions must be finite and positive');
  }
  const geometry = gridGeometryFor(input.widthM, input.lengthM, cellM);
  return {
    fieldId: input.fieldId,
    cellM,
    originEastingM: 0,
    originNorthingM: 0,
    widthCells: geometry.cols,
    heightCells: geometry.rows,
    chunkCells: 64,
  };
}

// @lat: [[engine-support#Engine support utilities#Scenario and seed commitment]]
/** Builds the exact canonical starting farm frozen in */
export function buildStartingState(
  catalog: LoadedCatalogBundle,
  options: StartingStateOptionsWithLegacySelectors = {},
): FarmState {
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
      return {
        machineId: machine.machine_id,
        equipmentId: machine.machine_id,
        condition: machine.condition,
        engineHours: machine.engine_hours,
        lastServiceEngineHours: machine.engine_hours ?? 0,
        maintenanceScheduled: false,
        winterExposureEligible: true,
        resaleValueCents: machine.resale_value_cents,
        fullConditionValueCents:
          machine.condition > 0
            ? Math.round((machine.resale_value_cents * 100) / machine.condition)
            : machine.resale_value_cents,
        ...(capacity === null
          ? {}
          : {
              fuelTankL: capacity,
              fuelCapacityL: capacity,
              fuelGrade: 'summer' as const,
            }),
      };
    },
  );

  // Opening-fleet value invariant: the persisted resale is the catalog anchor
  // applied once, and the full-condition basis is derived by dividing out the
  // stamped condition. NAV/quote readers must not re-apply either adjustment.
  machines.forEach((machine, index) => {
    const row = catalog.equipment.starting_fleet[index];
    if (row === undefined || row.machine_id !== machine.machineId) return;
    const expectedFull =
      row.condition > 0
        ? Math.round((row.resale_value_cents * 100) / row.condition)
        : row.resale_value_cents;
    if (
      machine.resaleValueCents !== row.resale_value_cents ||
      machine.fullConditionValueCents !== expectedFull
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
                sourceId: `catalog:${crop.id}#provenance.economics`,
                sourceLabel: 'Catalog crop economics',
                confidence: crop.provenance.economics.confidence,
                citation: `catalog/data/crops/${crop.id}.json#provenance.economics`,
              },
            ],
          ],
    ),
  );
  const openingInventoryValueCents = INVENTORY.reduce(
    (total, lot) => total + lot.valueCents,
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
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: STARTING_CASH_CENTS + openingInventoryValueCents,
      },
    ],
  );

  const soil = startingSoil();
  const openingSetbacks = boundedOpeningSetbackFields(
    options.setbackDistances === undefined
      ? undefined
      : {
          ...parcelSetbackDistances(lease.features),
          ...options.setbackDistances,
        },
  );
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
  // distinct per-zone soils; the stored gridRef uses the default 1 m cell size.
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
      undefined,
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

  const state: FarmState = {
    schemaVersion: 1,
    configId: 'standard',
    clock,
    finance: {
      cashCents: STARTING_CASH_CENTS,
      debtCents: 0,
      operatingLineCents: OPERATING_LINE_CENTS,
      householdDrawCentsPerMonth: HOUSEHOLD_DRAW_CENTS_PER_MONTH,
      termLoans: [],
      negativeCashDays: 0,
      insolventDays: 0,
      propertyTaxInstallmentsPaid: 0,
    },
    leases: { agreements: [startingLease] },
    market: createMarketState(marketBasePrices, marketBasePriceProvenance),
    land: { parcels },
    fields,
    machinery: { machines },
    structures: STRUCTURES.map((structure) =>
      applyStructureConditionWrite(structure, structure.condition),
    ),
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
        health: 100,
        consecutiveWorkDays: 0,
        workedHoursToday: 0,
      },
      ownerLifecycle: createOwnerLifecycle(),
    },
    neighbours,
    reputation: createReputationState([
      ...Object.values(COUNTERPARTY),
      NAMED_LANDLORD_ID,
      ...neighbours.map((neighbour) => `neighbour:${neighbour.id}`),
    ]),
  };

  const withInfrastructure = OPENING_INFRASTRUCTURE.reduce<FarmState>(
    (next, row) =>
      addInfrastructureAsset(next, {
        id: row.id,
        kind: row.kind,
        conditionPct: 70,
        repairCostCents: Math.max(
          1,
          Math.round(infrastructureRegistrationCostCents(row.kind) * 0.15),
        ),
      }),
    state,
  );
  assertStateInvariants(withInfrastructure);
  return withInfrastructure;
}
