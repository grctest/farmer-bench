/** Acceptance regressions for the TMR mixer wagon findings (TM-01..TM-10). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  CALIBRATION_WORKER_HOURS,
  tmrCalibrationDebitPct,
} from '../../../src/farmbench/engine/calibration.ts';
import { machineryLeaseNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { evaluateRation } from '../../../src/farmbench/engine/livestock-ration.ts';
import {
  FUEL_TANK_RESERVE_L,
  lowFuelReserveObservation,
  terrainFuelUplift,
  weatherWearMultiplier,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-tmr-mixer]]
const catalog = await loadCatalogBundle();
const catalogView = { machines: catalog.equipment.machines };
const DAIRY_ID = 'H-TMR-DAIRY';

/** Opening farm state. */
function baseState() {
  return buildStartingState(catalog);
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Issued id of a freshly bought wagon, read from the tool result. */
const WAGON_ID = (() => {
  const tool = findTool('buy_machine');
  if (tool === undefined) throw new Error('buy_machine missing');
  const bought = tool.invoke(
    baseState(),
    { equipmentId: 'tmr_mixer' },
    {
      catalog,
    },
  );
  if (bought.code !== 'OK') throw new Error('wagon purchase failed');
  return String(dataOf(bought)['machineId']);
})();

/** Buy a wagon and treat its seven-day lead time as elapsed. */
function withWagon(state: ReturnType<typeof baseState>) {
  const tool = findTool('buy_machine');
  if (tool === undefined) throw new Error('buy_machine missing');
  const bought = tool.invoke(state, { equipmentId: 'tmr_mixer' }, { catalog });
  if (bought.code !== 'OK') throw new Error('wagon purchase failed');
  const machines = bought.state.machinery.machines.map((machine) =>
    machine.machineId === WAGON_ID
      ? { ...machine, availableYearIndex: 0, availableDay: 1 }
      : machine,
  );
  return {
    ...bought.state,
    machinery: { ...bought.state.machinery, machines },
  };
}

/** A wagon with explicit condition/tank values for failure branches. */
function withWagonAt(
  state: ReturnType<typeof baseState>,
  patch: { readonly condition?: number; readonly fuelTankL?: number },
) {
  const withMachine = withWagon(state);
  const machines = withMachine.machinery.machines.map((machine) =>
    machine.machineId === WAGON_ID ? { ...machine, ...patch } : machine,
  );
  return { ...withMachine, machinery: { ...withMachine.machinery, machines } };
}

/** Four catalog feed lots, each large enough for the acceptance mix. */
function withFeedLots(state: ReturnType<typeof baseState>) {
  const lots = [
    {
      id: 'L-TMR-HAY',
      productId: 'hay',
      quantity: 1000,
      unit: 'kg',
      valueCents: 18_000,
    },
    {
      id: 'L-TMR-SIL',
      productId: 'silage',
      quantity: 1000,
      unit: 'kg',
      valueCents: 6_000,
    },
    {
      id: 'L-TMR-GRN',
      productId: 'cattle-grain',
      quantity: 1000,
      unit: 'kg',
      valueCents: 30_000,
    },
    {
      id: 'L-TMR-MIN',
      productId: 'mineral-mix',
      quantity: 1000,
      unit: 'kg',
      valueCents: 200_000,
    },
  ];
  return { ...state, inventory: [...state.inventory, ...lots] };
}

/** One dairy herd so the mix can stamp its top-dress window. */
function withDairy(state: ReturnType<typeof baseState>) {
  const template = state.livestock[0];
  if (template === undefined) throw new Error('opening herd missing');
  const herd = {
    ...template,
    id: DAIRY_ID,
    speciesId: 'dairy_cow',
    head: 10,
    productUnits: 0,
  };
  return { ...state, livestock: [...state.livestock, herd] };
}

/** A fully stocked, wagon-owning dairy farm. */
function readyFarm() {
  return withDairy(withFeedLots(withWagon(baseState())));
}

const MIX_ARGS = {
  hayLotId: 'L-TMR-HAY',
  hayKg: 200,
  silageLotId: 'L-TMR-SIL',
  silageKg: 200,
  grainLotId: 'L-TMR-GRN',
  grainKg: 550,
  mineralLotId: 'L-TMR-MIN',
  mineralKg: 50,
};

/** Invoke the public mixing tool. */
function mix(
  state: ReturnType<typeof baseState>,
  overrides: Record<string, unknown> = {},
) {
  const tool = findTool('mix_tmr');
  if (tool === undefined) throw new Error('mix_tmr missing');
  return tool.invoke(state, { ...MIX_ARGS, ...overrides }, { catalog });
}

/** Minimal bound work order for the capability gate. */
function workOrder(operation: WorkOrderState['operation']): WorkOrderState {
  const state = baseState();
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id: `WO-TMR-${operation}`,
        operation,
        fieldId: field.id,
        acres: field.acres,
        plan,
        priority: 0,
        createdTick: state.clock.ticks,
      }),
      WAGON_ID,
      'W-owner',
    ),
    state.clock.ticks,
  );
}

describe('TM-01 machine-bound ration loop', () => {
  test('a delivered wagon mixes, debits lots, posts fuel/wear and stamps the herd', () => {
    const state = readyFarm();
    const before = state.machinery.machines.find(
      (machine) => machine.machineId === WAGON_ID,
    );
    const result = mix(state);
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find(
      (candidate) => candidate.productId === 'tmr-ration',
    );
    expect(lot?.components).toEqual([
      'hay',
      'silage',
      'cattle-grain',
      'mineral-mix',
    ]);
    expect(lot?.quantity).toBe(1000);
    expect(
      result.state.inventory.find((candidate) => candidate.id === 'L-TMR-SIL')
        ?.quantity,
    ).toBe(800);
    const after = result.state.machinery.machines.find(
      (machine) => machine.machineId === WAGON_ID,
    );
    expect(after?.condition).toBeLessThan(before?.condition ?? 0);
    expect(after?.engineHours).toBeGreaterThan(before?.engineHours ?? 0);
    expect(result.state.ledger.postings.length).toBeGreaterThan(
      state.ledger.postings.length,
    );
    // Mixing is not feeding: the 7-day top-dress is stamped only when the
    // resulting lot is actually fed.
    expect(
      result.state.livestock.find((herd) => herd.id === DAIRY_ID)
        ?.fedTMRUntilDay,
    ).toBeUndefined();
    expect(dataOf(result)['fedTMRUntilDay']).toBeUndefined();
  });

  test('no wagon, or a grounded wagon, rejects without mutating state', () => {
    const stocked = withDairy(withFeedLots(baseState()));
    const missing = mix(stocked);
    expect(missing.code).toBe('NO_CAPABLE_EQUIPMENT');
    expect(dataOf(missing)['enablingTool']).toBe('buy_machine');
    expect(missing.state).toBe(stocked);

    const grounded = withWagonAt(stocked, { condition: 30 });
    const refused = mix(grounded);
    expect(refused.code).toBe('NO_CAPABLE_EQUIPMENT');
    expect(dataOf(refused)['enablingTool']).toBe('repair_machine');
    expect(refused.state).toBe(grounded);
  });
});

describe('TM-02 closed provider schema for mix_tmr', () => {
  test('the exported schema and dispatch validator admit every handler key', () => {
    const tool = findTool('mix_tmr');
    if (tool === undefined) throw new Error('mix_tmr missing');
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'mix_tmr',
    );
    const properties = schema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    for (const key of [
      'hayLotId',
      'hayKg',
      'silageLotId',
      'silageKg',
      'grainLotId',
      'grainKg',
      'mineralLotId',
      'mineralKg',
    ]) {
      expect(properties?.[key]).toBeDefined();
    }
    expect(validateToolArgs(tool, MIX_ARGS).ok).toBe(true);
  });

  test('an unknown key fails validation and a bad component lot is rejected', () => {
    const tool = findTool('mix_tmr');
    if (tool === undefined) throw new Error('mix_tmr missing');
    expect(validateToolArgs(tool, { ...MIX_ARGS, mystery: 1 }).ok).toBe(false);
    const state = readyFarm();
    const result = mix(state, { silageLotId: 'L-DOES-NOT-EXIST' });
    expect(result.code).toBe('INSUFFICIENT_INVENTORY');
    expect(result.state).toBe(state);
  });
});

describe('TM-03 persisted complete ration composition', () => {
  test('a four-component mix is complete and scores at multiplier 1', () => {
    const result = mix(readyFarm());
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find(
      (candidate) => candidate.productId === 'tmr-ration',
    );
    const verdict = evaluateRation(
      'dairy_cow',
      ['tmr-ration'],
      undefined,
      lot?.components ?? [],
    );
    expect(verdict.complete).toBe(true);
    expect(verdict.outputMultiplier).toBe(1);
    expect(lot?.grainSharePct).toBe(55);
  });

  test('a mix missing silage is incomplete and feeds no top-dress', () => {
    const incomplete = evaluateRation('dairy_cow', ['tmr-ration'], undefined, [
      'hay',
      'cattle-grain',
      'mineral-mix',
    ]);
    expect(incomplete.complete).toBe(false);
    expect(incomplete.missing).toEqual(['silage']);
    expect(incomplete.outputMultiplier).toBeLessThan(1);
    const state = readyFarm();
    const refused = mix(state, { silageLotId: '', silageKg: 0 });
    expect(refused.code).toBe('INSUFFICIENT_INVENTORY');
    expect(refused.state).toBe(state);
    expect(
      refused.state.livestock.find((herd) => herd.id === DAIRY_ID)
        ?.fedTMRUntilDay,
    ).toBeUndefined();
  });
});

describe('TM-04 lease expiry is a real return', () => {
  test('at expiry the machine leaves, a return notice posts and binding fails', () => {
    const stocked = withFeedLots(baseState());
    const wagon = withWagon(stocked).machinery.machines.find(
      (machine) => machine.machineId === WAGON_ID,
    );
    if (wagon === undefined) throw new Error('wagon missing');
    const leased = {
      ...stocked,
      machinery: {
        ...stocked.machinery,
        machines: [
          ...stocked.machinery.machines.filter(
            (machine) => machine.machineId !== WAGON_ID,
          ),
          {
            ...wagon,
            machineId: 'M-TMR-LEASED',
            leased: true,
            leaseExpiryYearIndex: 0,
            leaseExpiryDay: 1,
          },
        ],
      },
    };
    const verdict = machineCapabilityVerdict(
      leased,
      workOrder('construct'),
      leased.machinery.machines.find(
        (machine) => machine.machineId === 'M-TMR-LEASED',
      ) ?? wagon,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('MACHINE_NOT_DELIVERED');
    expect(verdict.data.reason).toBe('lease_expired');

    const clock = { ...leased.clock, day: 2, ticks: 1 };
    const returned = machineryLeaseNight(leased, {
      clock,
      seed: 'tmr-lease',
      inspectionProbability: 0,
    });
    expect(
      returned.machinery.machines.some(
        (machine) => machine.machineId === 'M-TMR-LEASED',
      ),
    ).toBe(false);
    expect(
      returned.notices.some((notice) => notice.code === 'LEASE_RETURN'),
    ).toBe(true);
  });

  test('before expiry the wagon stays usable and no return notice posts', () => {
    const state = withWagon(withFeedLots(baseState()));
    const wagon = state.machinery.machines.find(
      (machine) => machine.machineId === WAGON_ID,
    );
    const tractor = state.machinery.machines.find(
      (machine) => machine.machineId === 'utility_tractor_75',
    );
    if (wagon === undefined || tractor === undefined) {
      throw new Error('wagon or power unit missing');
    }
    const leased = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === WAGON_ID
            ? {
                ...machine,
                leased: true,
                leaseExpiryYearIndex: 0,
                leaseExpiryDay: 2,
              }
            : machine,
        ),
      },
    };
    const verdict = machineCapabilityVerdict(
      leased,
      workOrder('construct'),
      { ...tractor, attachmentId: 'tmr_mixer' },
      catalogView,
    );
    expect(verdict.ok).toBe(true);
    const untouched = machineryLeaseNight(leased, {
      clock: { ...state.clock, day: 1 },
      seed: 'tmr-lease',
      inspectionProbability: 0,
    });
    expect(
      untouched.notices.some((notice) => notice.code === 'LEASE_RETURN'),
    ).toBe(false);
    expect(
      untouched.machinery.machines.some(
        (machine) => machine.machineId === WAGON_ID,
      ),
    ).toBe(true);
  });
});

describe('TM-05 wear, fuel and reserve on the mixing path', () => {
  test('weather multipliers and the closed-schema draw are state-derived', () => {
    expect(weatherWearMultiplier(undefined)).toBe(1);
    expect(
      weatherWearMultiplier({ waterFraction: 0.9, trafficOverride: true }),
    ).toBe(3.75);
    expect(
      terrainFuelUplift({ waterFraction: 0.9, trafficOverride: true }),
    ).toBe(0.25);
    const baseline = mix(readyFarm());
    const forced = mix(readyFarm(), {
      padWaterFraction: 0.9,
      trafficOverride: true,
    });
    expect(baseline.code).toBe('OK');
    expect(forced.code).toBe('OK');
    expect(Number(dataOf(forced)['fuelBurnL'])).toBeGreaterThan(
      Number(dataOf(baseline)['fuelBurnL']),
    );
    expect(Number(dataOf(forced)['wearPoints'])).toBeGreaterThan(
      Number(dataOf(baseline)['wearPoints']),
    );
  });

  test('a tank at the 5 L reserve refuses the mix', () => {
    const state = withWagonAt(withFeedLots(withDairy(baseState())), {
      fuelTankL: FUEL_TANK_RESERVE_L,
    });
    const result = mix(state);
    expect(result.code).toBe('FUEL_RESERVE_LOW');
    expect(dataOf(result)['enablingTool']).toBe('refuel');
    expect(result.state).toBe(state);
    expect(lowFuelReserveObservation({ fuelTankL: 5 }).alertCode).toBe(
      'FUEL_RESERVE_LOW',
    );
  });
});

describe('TM-06 mixer calibration seam', () => {
  test('overdue calibration debits the ration and a mixer calibration clears it', () => {
    expect(CALIBRATION_KINDS).toContain('tmr_mixer');
    expect(CALIBRATION_INTERVAL_DAYS['tmr_mixer']).toBe(180);
    expect(CALIBRATION_WORKER_HOURS['tmr_mixer']).toBe(1);
    const overdue = mix(readyFarm());
    expect(overdue.code).toBe('OK');
    expect(Number(dataOf(overdue)['calibrationDebitPct'])).toBe(0.1);
    expect(
      overdue.state.notices.some(
        (notice) => notice.code === 'CALIBRATION_STATUS',
      ),
    ).toBe(true);

    const tool = findTool('calibrate_equipment');
    if (tool === undefined) throw new Error('calibrate_equipment missing');
    const calibrated = tool.invoke(
      readyFarm(),
      { machineId: WAGON_ID, kind: 'tmr_mixer' },
      { catalog },
    );
    expect(calibrated.code).toBe('OK');
    const after = mix(calibrated.state);
    expect(Number(dataOf(after)['calibrationDebitPct'])).toBe(0);
  });

  test('other kinds and a fresh mixer are unchanged', () => {
    const tool = findTool('calibrate_equipment');
    if (tool === undefined) throw new Error('calibrate_equipment missing');
    const state = withWagon(withFeedLots(withDairy(baseState())));
    const planter = tool.invoke(
      state,
      { machineId: WAGON_ID, kind: 'planter' },
      { catalog },
    );
    expect(planter.code).toBe('CALIBRATION_NOT_APPLICABLE');
    expect(dataOf(planter)['validKinds']).toEqual(['tmr_mixer']);
    const mixer = tool.invoke(
      state,
      { machineId: WAGON_ID, kind: 'tmr_mixer' },
      { catalog },
    );
    expect(mixer.code).toBe('OK');
    expect(tmrCalibrationDebitPct(false)).toBe(0);
    expect(tmrCalibrationDebitPct(true)).toBe(0.1);
  });
});

describe('TM-07 per-machine construct capability', () => {
  test('only a delivered wagon binds a ration order', () => {
    const opening = baseState();
    const powerUnit = opening.machinery.machines.find(
      (machine) => machine.machineId === 'utility_tractor_75',
    );
    if (powerUnit === undefined) throw new Error('power unit missing');
    expect(
      machineCapabilityVerdict(
        opening,
        workOrder('construct'),
        { ...powerUnit, attachmentId: 'tmr_mixer' },
        catalogView,
      ).ok,
    ).toBe(true);
    const tractor = {
      ...powerUnit,
      machineId: 'M-TRACTOR',
    };
    const verdict = machineCapabilityVerdict(
      baseState(),
      workOrder('construct'),
      tractor,
      catalogView,
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('NO_CAPABLE_EQUIPMENT');
  });

  test('a non-mixer cannot mix even when no wagon is owned', () => {
    const state = withFeedLots(withDairy(baseState()));
    const powerUnit = state.machinery.machines.find(
      (machine) => machine.machineId === 'utility_tractor_75',
    );
    if (powerUnit === undefined) throw new Error('power unit missing');
    const result = mix(state, { machineId: powerUnit.machineId });
    expect(result.code).toBe('NO_CAPABLE_EQUIPMENT');
  });
});

describe('TM-08 observation fuel view', () => {
  test('a tank at reserve is counted and reported from fuelTankL', () => {
    const state = withWagonAt(baseState(), { fuelTankL: 5 });
    const observation = buildObservation(state);
    expect(observation.v6?.fuel.lowReserveCount).toBe(1);
    const row = observation.v6?.fuel.machines.find(
      (entry) => entry.machineId === WAGON_ID,
    );
    expect(row?.fuelL).toBe(5);
    expect(row?.reserveL).toBe(5);
  });

  test('a full tank raises no false low-fuel alert', () => {
    const state = withWagonAt(baseState(), { fuelTankL: 100 });
    const observation = buildObservation(state);
    expect(observation.v6?.fuel.lowReserveCount).toBe(0);
    expect(lowFuelReserveObservation({ fuelTankL: 100 }).lowReserve).toBe(
      false,
    );
  });
});

describe('TM-09 specialist wagons do not add field capacity', () => {
  test('buying a wagon adds no generic field-machine slot', () => {
    const opening = baseState();
    const state = withWagon(opening);
    const slots = capacityResourcesForState(
      state,
      DEFAULT_CAPACITY_RESOURCES,
      catalog.equipment,
    );
    const before = capacityResourcesForState(
      opening,
      DEFAULT_CAPACITY_RESOURCES,
      catalog.equipment,
    );
    expect(slots.machines).toBe(before.machines);
  });

  test('a tractor-driven fleet is unchanged by buying a mixer', () => {
    const tractor = withWagon(baseState()).machinery.machines.find(
      (machine) => machine.machineId === WAGON_ID,
    );
    if (tractor === undefined) throw new Error('machine missing');
    const base = baseState();
    const fleet = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: [
          ...base.machinery.machines,
          {
            ...tractor,
            machineId: 'M-TRACTOR-ONLY',
            equipmentId: 'utility_tractor_75',
          },
        ],
      },
    };
    const withMixer = {
      ...fleet,
      machinery: {
        ...fleet.machinery,
        machines: [
          ...fleet.machinery.machines,
          { ...tractor, machineId: WAGON_ID },
        ],
      },
    };
    expect(
      capacityResourcesForState(
        fleet,
        DEFAULT_CAPACITY_RESOURCES,
        catalog.equipment,
      ).machines,
    ).toBe(
      capacityResourcesForState(
        withMixer,
        DEFAULT_CAPACITY_RESOURCES,
        catalog.equipment,
      ).machines,
    );
  });
});

describe('TM-10 pad and feed condition gate', () => {
  test('frozen feed and untrafficable pads reject unless forced', () => {
    const frozenState = readyFarm();
    const frozen = mix(frozenState, { silageFrozen: true });
    expect(frozen.code).toBe('FEED_FROZEN');
    expect(dataOf(frozen)['enablingTool']).toBe('mix_tmr');
    expect(frozen.state).toBe(frozenState);

    const muddy = mix(readyFarm(), { padWaterFraction: 0.9 });
    expect(muddy.code).toBe('PAD_UNTRAFFICABLE');

    const forced = mix(readyFarm(), {
      silageFrozen: true,
      padWaterFraction: 0.9,
      trafficOverride: true,
    });
    expect(forced.code).toBe('OK');
    expect(dataOf(forced)['condition']).toMatchObject({
      frozenSilage: true,
      trafficOverride: true,
    });
    const observation = buildObservation(forced.state);
    expect(observation.tmrMixing?.frozenFeedCount).toBe(1);
    expect(observation.tmrMixing?.untrafficablePadCount).toBe(1);
    expect(observation.tmrMixing?.enablingTool).toBe('mix_tmr');
  });

  test('dry pad and thawed feed mix without a hidden penalty', () => {
    const result = mix(readyFarm());
    expect(result.code).toBe('OK');
    expect(dataOf(result)['condition']).toMatchObject({
      frozenSilage: false,
      soakedHay: false,
      trafficOverride: false,
    });
    const observation = buildObservation(result.state);
    expect(observation.tmrMixing?.frozenFeedCount).toBe(0);
    expect(observation.tmrMixing?.untrafficablePadCount).toBe(0);
  });
});

/** Ready farm moved to a specific crop-year day. */
function withDay(
  state: ReturnType<typeof baseState>,
  day: number,
  yearIndex = 0,
) {
  return { ...state, clock: { ...state.clock, day, yearIndex } };
}

/** Ready farm whose feed lots are large enough for an oversize batch. */
function withBigLots(state: ReturnType<typeof baseState>) {
  return {
    ...state,
    inventory: state.inventory.map((lot) =>
      lot.unit === 'kg' ? { ...lot, quantity: 20_000 } : lot,
    ),
  };
}

describe('TM-11 catalog tank and refuel loop (TMR-F01/F09)', () => {
  test('a bought wagon stamps the catalog capacity and refuel clears the reserve', () => {
    const bought = withWagon(baseState());
    const wagon = bought.machinery.machines.find(
      (machine) => machine.machineId === WAGON_ID,
    );
    expect(wagon?.fuelCapacityL).toBe(100);
    expect(wagon?.fuelTankL).toBe(100);
    const empty = withWagonAt(readyFarm(), { fuelTankL: 5 });
    const low = mix(empty);
    expect(low.code).toBe('FUEL_RESERVE_LOW');
    const refuel = findTool('refuel');
    if (refuel === undefined) throw new Error('refuel missing');
    const filled = refuel.invoke(
      low.state,
      { machineId: WAGON_ID, litres: 95 },
      { catalog },
    );
    expect(filled.code).toBe('OK');
    expect(mix(filled.state).code).toBe('OK');
  });
});

describe('TM-12 state-derived pad and feed conditions (TMR-F02)', () => {
  test('a freezing day with no pad args derives the pad and feed gates', () => {
    const sheltered = withDay(readyFarm(), 330);
    const withStorage = {
      ...sheltered,
      inventory: sheltered.inventory.map((lot) =>
        lot.productId === 'silage' || lot.productId === 'hay'
          ? { ...lot, storageStructureId: 'SILO-1' }
          : lot,
      ),
    };
    const padRefusal = mix(withStorage);
    expect(padRefusal.code).toBe('PAD_UNTRAFFICABLE');
    expect(dataOf(padRefusal)['temperatureC']).toBeLessThan(2);

    const exposed = withDay(readyFarm(), 330);
    const frozenRefusal = mix(exposed);
    expect(frozenRefusal.code).toBe('FEED_FROZEN');
  });

  test('trafficOverride forces a freezing-day mix through', () => {
    const forced = mix(withDay(readyFarm(), 330), { trafficOverride: true });
    expect(forced.code).toBe('OK');
  });
});

describe('TM-13 work-rate slowdown and breakdown roll (TMR-F05)', () => {
  test('a worn wagon mixes slower than a fresh one', () => {
    const fresh = mix(withWagonAt(readyFarm(), { condition: 100 }));
    const worn = mix(withWagonAt(readyFarm(), { condition: 50 }));
    expect(fresh.code).toBe('OK');
    expect(worn.code).toBe('OK');
    expect(Number(dataOf(worn)['mixingHours'])).toBeGreaterThan(
      Number(dataOf(fresh)['mixingHours']),
    );
    expect(Number(dataOf(worn)['rateFactor'])).toBeLessThan(1);
  });

  test('a seeded low-condition mix can break the wagon', () => {
    const tool = findTool('mix_tmr');
    if (tool === undefined) throw new Error('mix_tmr missing');
    const state = withWagonAt(readyFarm(), { condition: 41 });
    const result = tool.invoke(state, MIX_ARGS, {
      catalog,
      seed: 'seed-108',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['brokeDown']).toBe(true);
    const machine = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === WAGON_ID,
    );
    expect(machine?.outOfService).toBe(true);
  });
});

describe('TM-14 seeded cold-start refusal (TMR-F04)', () => {
  test('a freezing day on summer diesel refuses the start and names refuel', () => {
    const tool = findTool('mix_tmr');
    if (tool === undefined) throw new Error('mix_tmr missing');
    const state = withDay(readyFarm(), 330);
    const refused = tool.invoke(
      state,
      { ...MIX_ARGS, trafficOverride: true },
      { catalog, seed: 'cold-4' },
    );
    expect(refused.code).toBe('COLD_START_REFUSED');
    expect(dataOf(refused)['enablingTool']).toBe('refuel');

    const winter = withDay(readyFarm(), 330);
    const machines = winter.machinery.machines.map((machine) =>
      machine.machineId === WAGON_ID
        ? { ...machine, winterDiesel: true }
        : machine,
    );
    const warmState = {
      ...winter,
      machinery: { ...winter.machinery, machines },
    };
    const ok = tool.invoke(
      warmState,
      { ...MIX_ARGS, trafficOverride: true },
      { catalog, seed: 'cold-4' },
    );
    expect(ok.code).toBe('OK');
  });
});

describe('TM-15 operator hours gate (TMR-F06)', () => {
  test('an exhausted owner day is refused and names the recovery tools', () => {
    const state = readyFarm();
    const exhausted = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          ...(state.extendedSystems?.wellbeing ?? {
            fatigue: 0,
            sleepDebt: 0,
            stress: 0,
            consecutiveWorkDays: 0,
          }),
          workedHoursToday: 24,
        },
      },
    };
    const refused = mix(exhausted);
    expect(refused.code).toBe('NO_OPERATOR');
    expect(dataOf(refused)['enablingTool']).toBe('hire_worker');
    expect(dataOf(refused)['alternativeTool']).toBe('rest_worker');
  });

  test('a healthy hired hand runs the batch and accrues pay', () => {
    const state = readyFarm();
    const withHand = {
      ...state,
      labour: {
        wagesPayableCents: 0,
        workers: [
          {
            id: 'W-TMR',
            role: 'operator',
            skill: 0.7,
            hourlyWageCents: 2000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
            certifications: ['equipment_training'],
          },
        ],
      },
    };
    const result = mix(withHand, { operatorId: 'W-TMR' });
    expect(result.code).toBe('OK');
    const operator = dataOf(result)['operator'] as
      | Record<string, unknown>
      | undefined;
    expect(Number(operator?.['payCents'])).toBeGreaterThan(0);
    expect(result.state.labour?.workers[0]?.payAccruedCents).toBeGreaterThan(0);
  });
});

describe('TM-16 batch cap and shortfall payload (TMR-F10/F11)', () => {
  test('an over-capacity batch is refused with the published cap', () => {
    const state = withBigLots(readyFarm());
    const refused = mix(state, {
      hayKg: 3000,
      silageKg: 3000,
      grainKg: 7000,
      mineralKg: 500,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(dataOf(refused)['maxBatchKg']).toBe(12_000);
  });

  test('a short lot names order_input with the required and available kg', () => {
    const result = mix(readyFarm(), { silageKg: 2000 });
    expect(result.code).toBe('INSUFFICIENT_INVENTORY');
    expect(dataOf(result)['enablingTool']).toBe('order_input');
    expect(dataOf(result)['requiredKg']).toBe(2000);
    expect(dataOf(result)['availableKg']).toBe(1000);
  });
});

describe('TM-17 lay-up hint and year boundary (TMR-F12/F16)', () => {
  test('a laid-up wagon names unlay_machine and stays blocked through the covered year', () => {
    const state = readyFarm();
    const laidUp = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === WAGON_ID
            ? {
                ...machine,
                laidUp: true,
                layUpYearIndex: 0,
                layUpThroughYearIndex: 1,
              }
            : machine,
        ),
      },
    };
    const refused = mix(laidUp);
    expect(refused.code).toBe('NO_CAPABLE_EQUIPMENT');
    expect(dataOf(refused)['enablingTool']).toBe('unlay_machine');
    expect(dataOf(refused)['alternativeTool']).toBe('draw_machine_from_layup');

    const nextYear = {
      ...laidUp,
      clock: { ...laidUp.clock, yearIndex: 1, day: 1 },
    };
    expect(mix(nextYear).code).toBe('NO_CAPABLE_EQUIPMENT');
  });
});

describe('TM-18 layer-ration cannot fill the grain line (TMR-F08)', () => {
  test('a layer-ration lot is rejected as the grain component', () => {
    const state = readyFarm();
    const switched = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-TMR-LAYER',
          productId: 'layer-ration',
          quantity: 1000,
          unit: 'kg',
          valueCents: 20_000,
        },
      ],
    };
    const refused = mix(switched, { grainLotId: 'L-TMR-LAYER' });
    expect(refused.code).toBe('INSUFFICIENT_INVENTORY');
  });
});

describe('TM-19 leased machine sale names a resolvable tool (TMR-F13)', () => {
  test('a leased wagon sale hint is not the land terminate_lease tool', () => {
    const state = readyFarm();
    const leased = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === WAGON_ID
            ? {
                ...machine,
                leased: true,
                leaseExpiryYearIndex: 0,
                leaseExpiryDay: 30,
                availableYearIndex: 0,
                availableDay: 1,
              }
            : machine,
        ),
      },
    };
    const sell = findTool('sell_machine');
    if (sell === undefined) throw new Error('sell_machine missing');
    const refused = sell.invoke(
      leased,
      { machineId: WAGON_ID },
      { catalog },
    );
    expect(refused.code).toBe('LEASED_MACHINE');
    expect(dataOf(refused)['enablingTool']).toBe('get_machinery_status');
  });
});
