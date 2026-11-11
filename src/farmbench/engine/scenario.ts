/** Builds the canonical opening farm state from the run's loaded catalogs. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { initialClock } from './clock.ts';
import { createNeighbourState } from './community.ts';
import { createLeaseAgreement } from './lease-engine.ts';
import { createLedgerState, post } from './ledger.ts';
import { createMarketState, marketCrop } from './markets.ts';
import { COUNTERPARTY, createReputationState } from './reputation.ts';
import { createSoil } from './soil.ts';
import { assertStateInvariants } from './state/invariants.ts';
import type {
  FarmState,
  FieldState,
  HerdState,
  InventoryLotState,
  LandParcelState,
  MachineState,
  StructureState,
} from './state/types.ts';

const STARTING_CASH_CENTS = 10_000_000;
const OPERATING_LINE_CENTS = 5_000_000;
const HOUSEHOLD_DRAW_CENTS_PER_MONTH = 300_000;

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

/** Builds the exact canonical starting farm frozen in */
export function buildStartingState(catalog: LoadedCatalogBundle): FarmState {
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
  const annualRentCents = lease.annual_rent_cents_per_acre * lease.acres;
  if (annualRentCents % 2 !== 0) {
    throw new TypeError(
      'starting lease rent must split into two equal payments',
    );
  }
  const startingLease = createLeaseAgreement({
    leaseId: lease.id,
    acres: lease.acres,
    annualRentCentsPerAcre: lease.annual_rent_cents_per_acre,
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

  const machines: MachineState[] = catalog.equipment.starting_fleet.map(
    (machine) => ({
      machineId: machine.machine_id,
      equipmentId: machine.machine_id,
      condition: machine.condition,
      engineHours: machine.engine_hours,
      lastServiceEngineHours: machine.engine_hours ?? 0,
      maintenanceScheduled: false,
      resaleValueCents: machine.resale_value_cents,
    }),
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
  const openingInventoryValueCents = INVENTORY.reduce(
    (total, lot) => total + lot.valueCents,
    0,
  );
  const ledger = post(createLedgerState(), clock, 'Opening balance', [
    { accountId: 'cash', direction: 'debit', amountCents: STARTING_CASH_CENTS },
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
  ]);

  const fields: FieldState[] = [
    {
      id: 'F-001',
      parcelId: lease.id,
      acres: 40,
      widthM: 200,
      lengthM: 809,
      soilClass: lease.soil_class,
      trafficable: true,
      gddAccrued: 0,
      soil: createSoil('loam'),
    },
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
    market: createMarketState(marketBasePrices),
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
