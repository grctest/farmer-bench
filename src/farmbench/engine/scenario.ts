/** Builds the canonical opening farm state from the run's loaded catalogs. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { uniform } from '../core/rng.ts';
import { initialClock } from './clock.ts';
import { createNeighbourState } from './community.ts';
import { assertFieldZones } from './field-zones.ts';
import { createLeaseAgreement } from './lease-engine.ts';
import { createLedgerState, postLedgerEntry } from './ledger.ts';
import { createMarketState, marketCrop } from './markets.ts';
import { COUNTERPARTY, createReputationState } from './reputation.ts';
import { createSoil, type SoilState } from './soil.ts';
import { initialStoneLoadForTexture } from './soil-grading.ts';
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

declare module './state/land-state.ts' {
  interface MachineState {
    readonly fuelGrade?: 'summer' | 'winter';
  }
}

const STARTING_CASH_CENTS = 10_000_000;
const OPERATING_LINE_CENTS = 5_000_000;
const HOUSEHOLD_DRAW_CENTS_PER_MONTH = 0;
/** Opening fleet is carried at a realistic economic resale basis, not list price. */
const STARTING_FLEET_VALUE_FACTOR = 0.6;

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

const INVENTORY: InventoryLotState[] = [
  {
    id: 'L-001',
    productId: 'diesel',
    quantity: 1_000,
    unit: 'L',
    valueCents: 120_000,
  },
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
 * Clone-half split for `realism_v1`: two zones in the single F-001 field
 * covering the same acres (first half floored, remainder on Z-02).
 * The `standard` 2-field path stays in lifecycle-drivers; this is the
 * realism replacement (same acres, headland remainder preserved).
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

/**
 * Attaches realism zone truth to a field: explicit zones + gridRef +
 * per-zone soil truth (each zone clones the field mean until §B/§C diverge
 * them). Zone-less input maps to the implicit 1-zone convention.
 */
export function attachRealismZonesToField(
  field: FieldState,
  zones: readonly ZoneState[],
  cellM?: SpatialCellM,
): FieldState {
  assertFieldZones(field.id, field.acres, [...zones]);
  const zoneSoils: Record<string, FieldState['soil']> = {};
  for (const zone of zones) {
    zoneSoils[zone.id] = { ...field.soil };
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

/** Options for realism zone attach on the canonical opening. */
export interface StartingStateOptions {
  /** When `realism_v1`, F-001 carries explicit zones + gridRef + zoneSoils. */
  readonly rulesetId?: RulesetId;
  /** Grid cell size for the stored gridRef (raster alloc deferred to §B). */
  readonly cellM?: SpatialCellM;
}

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
  return {
    fieldId: input.fieldId,
    cellM,
    originEastingM: 0,
    originNorthingM: 0,
    widthCells: Math.max(1, Math.ceil(input.widthM / cellM)),
    heightCells: Math.max(1, Math.ceil(input.lengthM / cellM)),
    chunkCells: 64,
  };
}

// @lat: [[engine-support#Engine support utilities#Scenario and seed commitment]]
/** Builds the exact canonical starting farm frozen in */
export function buildStartingState(
  catalog: LoadedCatalogBundle,
  options: StartingStateOptions = {},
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
    lease.annual_rent_cents_per_acre * lease.acres * 0.12,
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

  const fuelCapacityByMachine = new Map(
    catalog.equipment.machines.map((machine) => [
      machine.id,
      machine.fuel_capacity_l,
    ]),
  );
  const openingFuelledMachineId =
    catalog.equipment.starting_fleet[0]?.machine_id;
  const machines: MachineState[] = catalog.equipment.starting_fleet.map(
    (machine) => {
      const capacity =
        machine.machine_id === openingFuelledMachineId
          ? (fuelCapacityByMachine.get(machine.machine_id) ?? null)
          : null;
      return {
        machineId: machine.machine_id,
        equipmentId: machine.machine_id,
        condition: machine.condition,
        engineHours: machine.engine_hours,
        lastServiceEngineHours: machine.engine_hours ?? 0,
        maintenanceScheduled: false,
        resaleValueCents: Math.round(
          (machine.resale_value_cents *
            machine.condition *
            STARTING_FLEET_VALUE_FACTOR) /
            100,
        ),
        fullConditionValueCents: Math.round(
          machine.resale_value_cents * STARTING_FLEET_VALUE_FACTOR,
        ),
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
  const baseField: FieldState = {
    id: 'F-001',
    parcelId: lease.id,
    acres: 40,
    widthM: 200,
    lengthM: 809,
    soilClass: lease.soil_class,
    trafficable: true,
    gddAccrued: 0,
    soil,
    stoneLoad: initialStoneLoadForTexture(
      soil.texture,
      uniform('farmbench', 'scenario', 0, 'stone-load:F-001', 0),
    ),
  };
  // Standard emits no zones key (implicit 1-zone mapping preserved).
  // Realism attaches explicit 1-zone truth + gridRef + zoneSoils.
  const fields: FieldState[] =
    options.rulesetId === 'realism_v1'
      ? [
          attachRealismZonesToField(
            baseField,
            buildSingleZoneForField({
              fieldId: baseField.id,
              acres: baseField.acres,
              soilClass: baseField.soilClass,
            }),
            options.cellM,
          ),
        ]
      : [baseField];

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
    structures: STRUCTURES.map((structure) => ({ ...structure })),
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
    },
    neighbours,
    reputation: createReputationState([
      ...Object.values(COUNTERPARTY),
      ...neighbours.map((neighbour) => `neighbour:${neighbour.id}`),
    ]),
  };

  assertStateInvariants(state);
  return state;
}
