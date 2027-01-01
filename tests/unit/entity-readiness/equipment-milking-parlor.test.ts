/** Acceptance regressions for the milking-parlor entity findings MP-01..MP-12. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  CALIBRATION_WORKER_HOURS,
} from '../../../src/farmbench/engine/calibration.ts';
import { machineryLeaseNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { productUnitsPerHead } from '../../../src/farmbench/engine/livestock-tick-helpers.ts';
import {
  machineHoursUntilService,
  weatherWearMultiplier,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { configureToolEntries } from '../../../src/farmbench/tools/registry/machinery.ts';
import { configureMachineToolEntry } from '../../../src/farmbench/tools/registry/machinery-configure.ts';
import {
  exportToolSchemas,
  findTool,
  listTools,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-milking-parlor]]
const catalog = await loadCatalogBundle();
const SEED = 'equipment-milking-parlor';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function parlor(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: 'M-PARLOR',
    equipmentId: 'milking_parlor',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 9_000_000,
    fullConditionValueCents: 9_000_000,
    purchaseCostCents: 9_000_000,
    parlorStalls: 24,
    ...overrides,
  };
}

function herd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 1_000,
    manureKg: 0,
    lactationDay: 150,
    scc: 100,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
    ...overrides,
  };
}

function withParlor(
  machineOverrides: Partial<MachineState> = {},
  herdOverrides: Partial<HerdState> = {},
  base: FarmState = starter(),
): FarmState {
  return {
    ...base,
    machinery: {
      machines: [...base.machinery.machines, parlor(machineOverrides)],
    },
    livestock: [...base.livestock, herd(herdOverrides)],
  };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function collect(state: FarmState, args: Record<string, unknown> = {}) {
  return invoke('manage_livestock', state, {
    action: 'collect',
    product: 'milk',
    herdId: 'H-D01',
    ...args,
  });
}

const CALENDAR_ARGS = {
  daysInMilk: 150,
  peakYieldKg: 30,
  scc: 100,
  mastitis: 0,
  missed: 0,
  milkings: 2,
  speciesId: 'dairy_cow',
  tankDumpShareValue: 0,
  lactationDay: 150,
  milkFeedFactor: 1,
  yieldMultiplier: 1,
  wildlife: false,
  dailyProductUnitsPerHead: 20,
  layerCycle: null,
  headAfterFox: 10,
  clock: starter().clock,
};

describe('MP-01 parlor-bound milking', () => {
  test('positive: a delivered parlor consumes operator hours and mints one lot', () => {
    const state = withParlor();
    const result = collect(state);
    expect(result.code).toBe('OK');
    expect(result.state.inventory.length).toBe(state.inventory.length + 1);
    expect(result.state.ledger.postings.length).toBe(
      state.ledger.postings.length + 1,
    );
    const machine = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    // One collect is one milking session, not the whole day's schedule.
    expect(machine?.parlorOperatorHoursToday).toBe(0.63);
  });

  test('negative: a grounded parlor rejects without changing herd, lots or cash', () => {
    const state = withParlor({ condition: 20, outOfService: true });
    const result = collect(state);
    expect(result.code).toBe('MACHINE_OUT_OF_SERVICE');
    expect(result.data).toMatchObject({
      enablingTool: 'repair_machine',
      machineId: 'M-PARLOR',
    });
    expect(result.state).toBe(state);
  });

  test('negative: no parlor returns the enabling buy hint', () => {
    const state = {
      ...starter(),
      livestock: [...starter().livestock, herd()],
    };
    const result = collect(state);
    expect(result.code).toBe('PREREQUISITE');
    expect(result.data).toMatchObject({
      prerequisite: 'milking_parlor',
      enablingTool: 'buy_machine',
    });
  });
});

describe('MP-02 milking wears and can break the parlor', () => {
  test('positive: milking advances hours, lowers condition and recomputes resale', () => {
    const state = withParlor();
    const result = collect(state);
    const machine = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    expect(machine?.engineHours).toBe(0.63);
    expect(machine?.condition).toBeLessThan(100);
    expect(machine?.resaleValueCents).toBeLessThan(9_000_000);
    expect(machineHoursUntilService(machine ?? parlor())).toBeLessThan(100);
  });

  test('negative: an idle parlor keeps hours, condition and resale unchanged', () => {
    const state = withParlor({ condition: 85, engineHours: 40 });
    const result = invoke('manage_livestock', state, {
      action: 'inspect',
      herdId: 'H-D01',
    });
    expect(result.code).toBe('OK');
    expect(result.state.machinery).toBe(state.machinery);
  });

  test('positive: forced bad-condition milking applies the published wear multiplier', () => {
    const clean = collect(withParlor());
    const forced = collect(withParlor(), { force: true });
    const cleanMachine = clean.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    const forcedMachine = forced.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    expect(forcedMachine?.condition ?? 100).toBeLessThan(
      cleanMachine?.condition ?? 100,
    );
  });
});

describe('MP-03 lease expiry and auction guard', () => {
  test('positive: leased parlor is stamped, blocked at auction and removed at expiry', () => {
    const bought = invoke('lease_machine', starter(), {
      equipmentId: 'milking_parlor',
      machineId: 'M-LEASED',
    });
    expect(bought.code).toBe('OK');
    const leaseId = String(dataOf(bought)['machineId']);
    const leased = bought.state.machinery.machines.find(
      (machine) => machine.machineId === leaseId,
    );
    expect(leased?.leased).toBe(true);
    const listed = invoke('list_machine_auction', bought.state, {
      machineId: leaseId,
      reservePriceCents: 100,
    });
    expect(listed.code).toBe('LEASED_MACHINE');
    const expired = {
      ...bought.state,
      machinery: {
        machines: bought.state.machinery.machines.map((machine) =>
          machine.machineId === leaseId
            ? {
                ...machine,
                leaseExpiryYearIndex: 0,
                leaseExpiryDay: 1,
              }
            : machine,
        ),
      },
    };
    const returned = machineryLeaseNight(expired, {
      clock: { ...expired.clock, yearIndex: 0, day: 2, phase: 'night' },
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(
      returned.machinery.machines.some(
        (machine) => machine.machineId === leaseId,
      ),
    ).toBe(false);
    expect(
      returned.notices.some((notice) => notice.code === 'LEASE_RETURN'),
    ).toBe(true);
  });

  test('negative: collect refuses a leased parlor past its term', () => {
    const state = withParlor({
      leased: true,
      leaseExpiryYearIndex: 0,
      leaseExpiryDay: 1,
    });
    const result = collect(state);
    expect(result.code).toBe('PREREQUISITE');
    expect(result.data).toMatchObject({
      reason: 'lease term ended; the parlor was returned',
    });
  });
});

describe('MP-04 condition-sensitive milk and per-cow state', () => {
  test('positive: a worn parlor lowers nightly units and collect stamps the herd', () => {
    const fresh = productUnitsPerHead({
      ...CALENDAR_ARGS,
      herd: herd(),
      parlorCondition: 90,
    });
    const worn = productUnitsPerHead({
      ...CALENDAR_ARGS,
      herd: herd(),
      parlorCondition: 60,
    });
    expect(worn).toBeLessThan(fresh);
    const result = collect(
      withParlor(
        {},
        {
          individuals: [
            {
              id: 'A-1',
              herdId: 'H-D01',
              scc: 100,
              status: 'active',
            },
          ],
        },
      ),
    );
    expect(result.code).toBe('OK');
    const collectedHerd = result.state.livestock.find(
      (candidate) => candidate.id === 'H-D01',
    );
    expect(collectedHerd?.milkingParlorMachineId).toBe('M-PARLOR');
    expect(collectedHerd?.individuals?.[0]).toMatchObject({
      milkLbDay: expect.any(Number),
      scc: 100,
      saleBlocked: false,
    });
  });

  test('negative: an unbound herd keeps legacy full-yield units', () => {
    const unbound = productUnitsPerHead({ ...CALENDAR_ARGS, herd: herd() });
    const fresh = productUnitsPerHead({
      ...CALENDAR_ARGS,
      herd: herd(),
      parlorCondition: 100,
    });
    expect(unbound).toBe(fresh);
  });
});

describe('MP-05 parlor calibration', () => {
  test('positive: an overdue parlor raises SCC and a calibration restores the seam', () => {
    expect(CALIBRATION_KINDS).toContain('milking_parlor');
    expect(CALIBRATION_INTERVAL_DAYS.milking_parlor).toBeGreaterThan(0);
    expect(CALIBRATION_WORKER_HOURS.milking_parlor).toBeGreaterThan(0);
    const overdue = collect(
      withParlor({ calibrationDays: { milking_parlor: -365 } }, { scc: 100 }),
    );
    expect(overdue.code).toBe('OK');
    expect(
      overdue.state.notices.some(
        (notice) => notice.code === 'CALIBRATION_STATUS',
      ),
    ).toBe(true);
    const calibrated = invoke('calibrate_equipment', withParlor(), {
      machineId: 'M-PARLOR',
      kind: 'milking_parlor',
    });
    expect(calibrated.code).toBe('OK');
    const machine = calibrated.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    expect(machine).toMatchObject({ vacuumKpa: 42, linerHours: 0 });
  });

  test('negative: calibrating a planter leaves the parlor vacuum seam untouched', () => {
    const state = withParlor();
    const planter = invoke('calibrate_equipment', state, {
      machineId: 'M-PARLOR',
      kind: 'planter',
    });
    expect(planter.code).toBe('CALIBRATION_NOT_APPLICABLE');
    expect(planter.data).toMatchObject({
      machineId: 'M-PARLOR',
      kind: 'planter',
      validKinds: ['milking_parlor'],
    });
    expect(planter.state).toBe(state);
    const machine = planter.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    expect(machine?.vacuumKpa).toBeUndefined();
    expect(machine?.calibrationDays?.['planter']).toBeUndefined();
  });
});

describe('MP-06 service due gate', () => {
  test('positive: a parlor at the service interval can be scheduled', () => {
    const state = withParlor({
      engineHours: 100,
      lastServiceEngineHours: 0,
    });
    const result = invoke('schedule_maintenance', state, {
      machineId: 'M-PARLOR',
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.machinery.machines.find(
        (candidate) => candidate.machineId === 'M-PARLOR',
      )?.maintenanceScheduled,
    ).toBe(true);
  });

  test('negative: a fresh parlor is refused with SERVICE_NOT_DUE', () => {
    const result = invoke('schedule_maintenance', withParlor(), {
      machineId: 'M-PARLOR',
    });
    expect(result.code).toBe('SERVICE_NOT_DUE');
    expect(result.data).toMatchObject({
      enablingTool: 'manage_livestock action:collect',
    });
  });
});

describe('MP-07 milking cadence in the provider schema', () => {
  test('positive: manage_livestock advertises and persists a 3× cadence', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    const properties = schema?.inputSchema['properties'] as
      | Record<string, Record<string, unknown>>
      | undefined;
    expect(properties?.['times_per_day']).toMatchObject({
      type: 'integer',
      maximum: 3,
    });
    const result = invoke('manage_livestock', withParlor(), {
      action: 'set_milking',
      herdId: 'H-D01',
      timesPerDay: 3,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((candidate) => candidate.id === 'H-D01')
        ?.milkingsPerDay,
    ).toBe(3);
  });

  test('negative: the schema rejects a 4× cadence', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    const properties = schema?.inputSchema['properties'] as
      | Record<string, Record<string, number>>
      | undefined;
    expect(properties?.['times_per_day']?.['maximum']).toBe(3);
  });
});

describe('MP-08 six-stall concurrency', () => {
  test('positive: the catalog and acquired machine carry six stalls', () => {
    const row = catalog.equipment.machines.find(
      (machine) => machine.id === 'milking_parlor',
    );
    expect(row).toMatchObject({ stalls: 6 });
    expect(parlor({ parlorStalls: 6 }).parlorStalls).toBe(6);
    const six = collect(
      withParlor(
        { parlorStalls: 6 },
        {
          individuals: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].map((id) => ({
            id,
            herdId: 'H-D01',
            status: 'active' as const,
          })),
        },
      ),
      {
        animalIds: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'],
      },
    );
    expect(six.code).toBe('OK');
  });

  test('negative: seven concurrent cows are refused', () => {
    const result = collect(withParlor({ parlorStalls: 6 }), {
      animalIds: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'],
    });
    expect(result.code).toBe('PARLOR_OVER_CAPACITY');
    expect(result.data).toMatchObject({ stalls: 6, requestedCows: 7 });
  });

  test('negative: a full daily session returns PARLOR_BUSY', () => {
    const state = withParlor(
      {
        parlorStalls: 6,
        parlorSessionCows: 6,
        parlorSessionDay: starter().clock.day,
        parlorSessionYearIndex: starter().clock.yearIndex,
      },
      { head: 6 },
    );
    const result = collect(state);
    expect(result.code).toBe('PARLOR_BUSY');
    expect(result.data).toMatchObject({ cowsInSession: 6, stalls: 6 });
  });
});

describe('MP-09 weather and force exposure', () => {
  test('positive: a forced approach is priced through the wear multiplier', () => {
    const baseline = collect(withParlor());
    const forced = collect(withParlor(), { force: true });
    const baseMachine = baseline.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    const forcedMachine = forced.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    expect(forcedMachine?.weatherWearDeltaPct ?? 0).toBeGreaterThan(
      baseMachine?.weatherWearDeltaPct ?? 0,
    );
  });

  test('negative: a clean, dry floor applies the 1× baseline', () => {
    expect(weatherWearMultiplier(undefined)).toBe(1);
    expect(weatherWearMultiplier({ temperatureC: 12 })).toBe(1);
  });
});

describe('MP-10 bulk-tank capacity gate', () => {
  test('positive: available capacity admits the draw and stamps used litres', () => {
    const base = withParlor();
    const state: FarmState = {
      ...base,
      machinery: {
        machines: [
          ...base.machinery.machines,
          {
            machineId: 'M-TANK',
            equipmentId: 'bulk_tank',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 2_200_000,
            milkCapacityL: 2_000,
            milkUsedL: 0,
          },
        ],
      },
    };
    const result = collect(state);
    expect(result.code).toBe('OK');
    const tank = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-TANK',
    );
    expect(tank?.milkUsedL).toBeGreaterThan(0);
  });

  test('negative: a full tank refuses collect without consuming the pool', () => {
    const base = withParlor({}, { tankMachineId: 'M-TANK' });
    const state: FarmState = {
      ...base,
      machinery: {
        machines: [
          ...base.machinery.machines,
          {
            machineId: 'M-TANK',
            equipmentId: 'bulk_tank',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 2_200_000,
            milkCapacityL: 10,
            milkUsedL: 10,
          },
        ],
      },
    };
    const result = collect(state);
    expect(result.code).toBe('TANK_FULL');
    expect(result.data).toMatchObject({
      enablingTool: 'sell_product',
      enablingArgs: { productId: 'milk' },
    });
    expect(result.state).toBe(state);
  });
});

describe('MP-11 configure barrel alias', () => {
  test('positive: configureToolEntries resolves to the real single entry', () => {
    expect(configureToolEntries).toBe(configureMachineToolEntry);
    expect(
      listTools().filter((entry) => entry.name === 'configure_machine').length,
    ).toBe(1);
  });
});

describe('MP-12 duplicate parlor and observation readiness', () => {
  test('positive: observation exposes condition, grounding and repair hint', () => {
    const state = withParlor({
      condition: 35,
      outOfService: true,
      readyTick: 9,
    });
    const view = buildObservation(state);
    const machine = view.infrastructure?.machines.find(
      (candidate) => candidate.machineId === 'M-PARLOR',
    );
    expect(machine).toMatchObject({
      condition: 35,
      grounded: true,
      readyTick: 9,
      enablingTool: 'repair_machine',
    });
  });

  test('negative: a second parlor is refused until the first is sold', () => {
    const state = withParlor();
    const duplicate = invoke('buy_machine', state, {
      equipmentId: 'milking_parlor',
      machineId: 'M-PARLOR-2',
    });
    expect(duplicate.code).toBe('DUPLICATE_EQUIPMENT');
    const replaced = {
      ...state,
      machinery: {
        machines: state.machinery.machines.filter(
          (machine) => machine.machineId !== 'M-PARLOR',
        ),
      },
    };
    expect(
      invoke('buy_machine', replaced, {
        equipmentId: 'milking_parlor',
        machineId: 'M-PARLOR-3',
      }).code,
    ).toBe('OK');
  });
});
