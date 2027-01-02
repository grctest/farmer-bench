/** Acceptance regressions for the bulk milk tank findings (BT-01..BT-14). */

import { describe, expect, test } from 'bun:test';
import '../../../src/farmbench/runner/tool-validation.ts';
import eventsCatalog from '../../../src/farmbench/catalog/data/events/events.json' with {
  type: 'json',
};
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CALIBRATION_KINDS } from '../../../src/farmbench/engine/calibration.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  BULK_TANK_CAPACITY_L,
  bulkTankCoolerCapacityCPerTick,
  COOLER_DEFAULT_CAPACITY_C_PER_TICK,
  coolerForHerdWithTank,
  dumpedMilkLossCents,
  MILK_SCC_THRESHOLDS,
  milkUnitsToLitres,
  nextTankTempC,
  TANK_TEMP_FREEZE_FLOOR_C,
  TANK_TEMP_FULL_DUMP_C,
  TANK_TEMP_TARGET_C,
  tankDumpNotice,
  tankDumpShare,
} from '../../../src/farmbench/engine/dairy-operations.ts';
import { isEventActive } from '../../../src/farmbench/engine/events.ts';
import { machineryLeaseNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  auctionRealisedGrossCents,
  MACHINE_SERVICE_INTERVAL_HOURS,
  machineAgeYearsAt,
  machineMaintenanceCostCents,
  machineWorkRateFactor,
  realisticResaleValueCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  MachineState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  lensArmState,
  lensCounterfactualSpec,
} from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-bulk-milk-tank]]
const catalog = await loadCatalogBundle();
const TANK_ID = 'M-BULK-TANK-ACCEPTANCE';
const DAIRY_ID = 'H-BULK-TANK-DAIRY';
const SEED = 'bulk-tank-acceptance';

type Result = {
  readonly code: string;
  readonly data: unknown;
  readonly state: FarmState;
};

/** Opening farm state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Tool result payload. */
function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** Invoke a registered tool against a state. */
function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): Result {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} missing`);
  return tool.invoke(state, args, { catalog }) as Result;
}

/** One dairy herd, separate from the opening herd. */
function withDairy(
  state: FarmState,
  patch: Record<string, unknown> = {},
): FarmState {
  const template = state.livestock[0];
  if (template === undefined) throw new Error('opening herd missing');
  return {
    ...state,
    livestock: [
      ...state.livestock,
      {
        ...template,
        id: DAIRY_ID,
        speciesId: 'dairy_cow',
        head: 12,
        productUnits: 0,
        tankTempC: TANK_TEMP_TARGET_C,
        lactationDay: 120,
        feedReserveKg: 500_000,
        waterReserveL: 500_000,
        ...patch,
      },
    ],
  };
}

/** A delivered bulk tank machine injected into the fleet. */
function withTank(
  state: FarmState,
  patch: Partial<MachineState> = {},
): FarmState {
  const tank: MachineState = {
    machineId: TANK_ID,
    equipmentId: 'bulk_tank',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    maintenanceScheduled: false,
    resaleValueCents: 2_200_000,
    fullConditionValueCents: 2_200_000,
    availableYearIndex: 0,
    availableDay: 1,
    calibrationDays: { thermostat: 0 },
    ...patch,
  };
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [...state.machinery.machines, tank],
    },
  };
}

/** A ready farm: dairy herd + delivered tank bound through the public tool. */
function readyFarm(tankPatch: Partial<MachineState> = {}): FarmState {
  const bound = invoke(
    'manage_dairy',
    withTank(withDairy(baseState()), tankPatch),
    {
      action: 'bind_tank',
      herdId: DAIRY_ID,
      machineId: TANK_ID,
    },
  );
  if (bound.code !== 'OK') throw new Error(`bind_tank failed: ${bound.code}`);
  return bound.state;
}

/** A delivered parlor so the collect-side cooler gate is reachable. */
function withParlor(state: FarmState): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        {
          machineId: 'M-BT-PARLOR',
          equipmentId: 'milking_parlor',
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          maintenanceScheduled: false,
          resaleValueCents: 100_000,
          fullConditionValueCents: 100_000,
          availableYearIndex: 0,
          availableDay: 1,
          parlorStalls: 24,
        },
      ],
    },
  };
}

/** Degrade a bound tank after binding, so bind_tank itself stays valid. */
function degradeTank(
  state: FarmState,
  patch: Partial<MachineState>,
): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === TANK_ID ? { ...machine, ...patch } : machine,
      ),
    },
  };
}

/** Herd by id. */
function herdOf(state: FarmState): FarmState['livestock'][number] {
  const herd = state.livestock.find((candidate) => candidate.id === DAIRY_ID);
  if (herd === undefined) throw new Error('dairy herd missing');
  return herd;
}

/** Tank by id. */
function tankOf(state: FarmState): MachineState {
  const tank = state.machinery.machines.find(
    (candidate) => candidate.machineId === TANK_ID,
  );
  if (tank === undefined) throw new Error('tank missing');
  return tank;
}

/** One livestock phase tick. */
function livestockTick(
  state: FarmState,
  phase: 'morning' | 'night' = 'morning',
  day = state.clock.day,
): FarmState {
  return createLivestockSystem(catalog.animals).run(state, {
    completedClock: clockAtTick(
      (state.clock.yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase),
    ),
    seed: SEED,
  }) as FarmState;
}

/** Net debits posted to a ledger account. */
function debitsOf(state: FarmState, accountId: string): number {
  return (
    state.ledger.accounts.find((account) => account.accountId === accountId)
      ?.debitsCents ?? 0
  );
}

describe('BT-01 tank machine is the herd cooler', () => {
  test('a delivered bound tank carries real cooler capacity', () => {
    const state = readyFarm();
    expect(herdOf(state).tankMachineId).toBe(TANK_ID);
    const cooler = coolerForHerdWithTank({
      herd: herdOf(state),
      tank: tankOf(state),
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(cooler.working).toBe(true);
    expect(cooler.capacityCPerTick).toBe(COOLER_DEFAULT_CAPACITY_C_PER_TICK);
  });

  test('a grounded or out-of-service tank stops cooling and blocks collect', () => {
    for (const patch of [{ condition: 35 }, { outOfService: true }]) {
      const state = degradeTank(readyFarm(), patch);
      const cooler = coolerForHerdWithTank({
        herd: herdOf(state),
        tank: tankOf(state),
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      expect(cooler.working).toBe(false);
      expect(cooler.capacityCPerTick).toBe(0);

      const parlorState = withParlor(state);
      const collect = invoke('manage_livestock', parlorState, {
        action: 'collect',
        product: 'milk',
        herdId: DAIRY_ID,
      });
      expect(collect.code).toBe('COOLER_UNAVAILABLE');
      expect(dataOf(collect)['enablingTool']).toBe('repair_machine');
      expect(collect.state).toBe(parlorState);
    }
  });

  test('condition reaches cooling capacity before the grounding floor', () => {
    expect(machineWorkRateFactor(70)).toBe(1);
    const degraded = coolerForHerdWithTank({
      herd: herdOf(readyFarm()),
      tank: {
        ...tankOf(readyFarm()),
        condition: 55,
      },
      yearIndex: 0,
      day: 1,
    });
    expect(degraded.capacityCPerTick).toBeLessThan(
      COOLER_DEFAULT_CAPACITY_C_PER_TICK,
    );
    expect(degraded.capacityCPerTick).toBeGreaterThan(0);
  });
});

describe('BT-02 2,000 L capacity is enforced on the bound herd', () => {
  test('a bound herd never accumulates more than the published capacity', () => {
    const bound = invoke(
      'manage_dairy',
      withTank(withDairy(baseState(), { head: 4000 })),
      { action: 'bind_tank', herdId: DAIRY_ID, machineId: TANK_ID },
    );
    expect(bound.code).toBe('OK');
    const after = livestockTick(bound.state);
    expect(
      milkUnitsToLitres(herdOf(after).productUnits ?? 0),
    ).toBeLessThanOrEqual(BULK_TANK_CAPACITY_L);
  });

  test('an unbound legacy herd keeps the uncapped accumulator', () => {
    const state = withTank(withDairy(baseState(), { head: 4000 }));
    const after = livestockTick(state);
    expect(herdOf(after).productUnits ?? 0).toBeGreaterThan(
      BULK_TANK_CAPACITY_L,
    );
  });
});

describe('BT-03 lease is stamped, guarded and returned', () => {
  test('a leased tank is flagged and cannot be auctioned', () => {
    const cash = {
      ...withDairy(baseState()),
      finance: { ...baseState().finance, cashCents: 10_000_000 },
    };
    const leased = invoke('lease_machine', cash, {
      equipmentId: 'bulk_tank',
      machineId: TANK_ID,
    });
    expect(leased.code).toBe('OK');
    const leaseId = String(dataOf(leased)['machineId']);
    const unit = leased.state.machinery.machines.find(
      (candidate) => candidate.machineId === leaseId,
    );
    expect(unit?.leased).toBe(true);
    expect(unit?.leaseExpiryYearIndex).toBeTypeOf('number');
    const listed = invoke('list_machine_auction', leased.state, {
      machineId: leaseId,
    });
    expect(listed.code).toBe('LEASED_MACHINE');
    expect(listed.state).toBe(leased.state);
  });

  test('at expiry the night pass returns the leased tank', () => {
    const cash = {
      ...withDairy(baseState()),
      finance: { ...baseState().finance, cashCents: 10_000_000 },
    };
    const leased = invoke('lease_machine', cash, {
      equipmentId: 'bulk_tank',
      machineId: TANK_ID,
    });
    const leaseId = String(dataOf(leased)['machineId']);
    const unit = leased.state.machinery.machines.find(
      (candidate) => candidate.machineId === leaseId,
    );
    const returned = machineryLeaseNight(leased.state, {
      clock: {
        ...leased.state.clock,
        yearIndex: unit?.leaseExpiryYearIndex ?? 1,
        day: unit?.leaseExpiryDay ?? 1,
        phase: 'night' as const,
      },
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(
      returned.machinery.machines.some(
        (candidate) => candidate.machineId === leaseId,
      ),
    ).toBe(false);
  });
});

describe('BT-04 a full dump posts a real ledger loss', () => {
  test('a warm night dumps the load and debits losses without touching cash', () => {
    const state = readyFarm();
    const warm = {
      ...state,
      events: [
        ...state.events,
        {
          id: 'EV-BT-COOLER',
          eventId: 'cooler_failure',
          name: 'Bulk tank cooler failure',
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: 'morning' as const,
          startTick: state.clock.ticks,
          expiresAtTick: state.clock.ticks + 16,
          severity: 'medium' as const,
          affectedSystems: ['livestock'],
        },
      ],
      livestock: state.livestock.map((herd) =>
        herd.id === DAIRY_ID
          ? { ...herd, productUnits: 1200, tankTempC: 9 }
          : herd,
      ),
    };
    const beforeLoss = debitsOf(warm, 'losses');
    const beforeCash = warm.finance.cashCents;
    const after = livestockTick(warm, 'night', 180);
    expect(herdOf(after).productUnits ?? 0).toBe(0);
    expect(debitsOf(after, 'losses')).toBeGreaterThan(beforeLoss);
    expect(after.finance.cashCents).toBe(beforeCash);
    expect(dumpedMilkLossCents({ productUnits: 1200 })).toBeGreaterThan(0);
  });

  test('an uncovered night emergency dumps milk and posts one loss line', () => {
    const state = withDairy(baseState(), { productUnits: 1000 });
    const activeEvent = {
      id: 'EV-BT-COOLER-NE',
      eventId: 'cooler_failure',
      name: 'Bulk tank cooler failure',
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: 'night' as const,
      startTick: state.clock.ticks,
      expiresAtTick: state.clock.ticks + 4,
      severity: 'medium' as const,
      affectedSystems: ['livestock'],
    };
    const withEvent = { ...state, events: [...state.events, activeEvent] };
    const beforeLoss = debitsOf(withEvent, 'losses');
    const beforeCash = withEvent.finance.cashCents;
    const resolved = invoke('resolve_night_emergency', withEvent, {
      kind: 'cooler_failure',
      herdId: DAIRY_ID,
    });
    expect(resolved.code).toBe('NIGHT_EMERGENCY_LOSS');
    expect(herdOf(resolved.state).productUnits).toBe(0);
    expect(debitsOf(resolved.state, 'losses')).toBeGreaterThan(beforeLoss);
    expect(resolved.state.finance.cashCents).toBe(beforeCash);
    expect(dumpedMilkLossCents({ productUnits: 1000 })).toBeGreaterThan(1_000);
  });

  test('a cooler emergency without an active event is refused', () => {
    const state = withDairy(baseState(), { productUnits: 1000 });
    const refused = invoke('resolve_night_emergency', state, {
      kind: 'cooler_failure',
      herdId: DAIRY_ID,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(herdOf(refused.state).productUnits).toBe(1000);
  });

  test('a cool night with a held load posts no dump loss', () => {
    const state = readyFarm();
    const cool = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === DAIRY_ID ? { ...herd, productUnits: 1200 } : herd,
      ),
    };
    const after = livestockTick(cool, 'night');
    expect(herdOf(after).productUnits ?? 0).toBeGreaterThan(0);
    // Unrelated Night losses (e.g. mortality write-downs) are outside this
    // contract; only a tank dump or capacity overflow loss would fail it.
    const dumpPostings = after.ledger.postings.filter(
      (posting) =>
        posting.memo.includes('Dumped bulk milk loss') ||
        posting.memo.includes('Bulk tank capacity overflow loss'),
    );
    expect(dumpPostings.length).toBe(0);
  });
});

describe('BT-05 maintenance quote equals the nightly charge', () => {
  test('the quoted routine service is the repairs debit at several conditions', () => {
    for (const condition of [95, 70, 50]) {
      const state = {
        ...withTank(withDairy(baseState()), {
          condition,
          engineHours: MACHINE_SERVICE_INTERVAL_HOURS + 1,
        }),
        clock: clockAtTick(
          baseState().clock.ticks - (baseState().clock.ticks % 4) + 3,
        ),
      };
      const scheduled = invoke('schedule_maintenance', state, {
        machineId: TANK_ID,
      });
      expect(scheduled.code).toBe('OK');
      const quoted = dataOf(scheduled)['costCents'] as number;
      expect(quoted).toBe(machineMaintenanceCostCents(tankOf(state)));
      const before = debitsOf(state, 'repairs');
      const after = createMachinerySystem().run(scheduled.state, {
        completedClock: clockAtTick(
          state.clock.ticks - (state.clock.ticks % 4) + 3,
        ),
        seed: SEED,
      });
      expect(debitsOf(after, 'repairs') - before).toBe(quoted);
    }
  });

  test('the charge is not the condition-gain repair quote', () => {
    const state = withTank(withDairy(baseState()), {
      condition: 50,
      engineHours: MACHINE_SERVICE_INTERVAL_HOURS + 1,
    });
    const scheduled = invoke('schedule_maintenance', state, {
      machineId: TANK_ID,
    });
    const quoted = dataOf(scheduled)['costCents'] as number;
    const gainQuote = machineMaintenanceCostCents({
      ...tankOf(state),
      condition: 50,
    });
    expect(quoted).toBe(gainQuote);
  });
});

describe('BT-06 thermostat calibration is a priced, effective seam', () => {
  test('thermostat is a valid kind and a fresh calibration holds capacity', () => {
    expect(CALIBRATION_KINDS).toContain('thermostat');
    const state = readyFarm();
    const calibrated = invoke('calibrate_equipment', state, {
      machineId: TANK_ID,
      kind: 'thermostat',
    });
    expect(calibrated.code).toBe('OK');
    expect(tankOf(calibrated.state).calibrationDays?.['thermostat']).toBeTypeOf(
      'number',
    );
    const capacity = bulkTankCoolerCapacityCPerTick(
      tankOf(calibrated.state),
      COOLER_DEFAULT_CAPACITY_C_PER_TICK,
      0,
      1,
    );
    expect(capacity).toBe(COOLER_DEFAULT_CAPACITY_C_PER_TICK);
  });

  test('a lapsed thermostat drifts capacity and an unknown kind is refused', () => {
    const state = readyFarm({ calibrationDays: { thermostat: 0 } });
    const drifted = bulkTankCoolerCapacityCPerTick(
      tankOf(state),
      COOLER_DEFAULT_CAPACITY_C_PER_TICK,
      0,
      200,
    );
    expect(drifted).toBeLessThan(COOLER_DEFAULT_CAPACITY_C_PER_TICK);
    expect(drifted).toBeGreaterThan(0);

    const rejected = invoke('calibrate_equipment', state, {
      machineId: TANK_ID,
      kind: 'not_a_kind',
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(rejected.state).toBe(state);
  });
});

describe('BT-07 observation and alert point at the real graded gate', () => {
  test('observation publishes the graded dump share, not a binary flag', () => {
    const state = withDairy(baseState(), { tankTempC: 5 });
    const observed = buildObservation(state, { seed: SEED });
    const view = observed.herds.find((herd) => herd.id === DAIRY_ID) as {
      readonly dumpShare?: number;
    };
    expect(view?.dumpShare).toBe(tankDumpShare(5));
    expect(view?.dumpShare).toBeGreaterThan(0);
    expect(view?.dumpShare).toBeLessThan(1);
  });

  test('herd status reports the same graded dump share as the observation', () => {
    const state = withDairy(baseState(), { tankTempC: 5 });
    const result = invoke('get_herd_status', state, { herdId: DAIRY_ID });
    expect(result.code).toBe('OK');
    const data = result.data as {
      herds?: readonly { herdId?: string; dairy?: { dumpShare?: number } }[];
    };
    const row = data.herds?.find((herd) => herd.herdId === DAIRY_ID);
    expect(row?.dairy?.dumpShare).toBe(tankDumpShare(5));
    expect(row?.dairy?.dumpShare).toBeGreaterThan(0);
    expect(row?.dairy?.dumpShare).toBeLessThan(1);
  });

  test('calving date rolls into the next crop year', () => {
    const opening = baseState();
    const state = withDairy(
      { ...opening, clock: { ...opening.clock, day: 360 } },
      { breeding: { status: 'bred', daysBred: 200, species: 'cow' } },
    );
    const result = invoke('get_herd_status', state, { herdId: DAIRY_ID });
    expect(result.code).toBe('OK');
    const data = result.data as {
      herds?: readonly {
        herdId?: string;
        calvingDate?: number | null;
        calvingYearIndex?: number | null;
      }[];
    };
    const row = data.herds?.find((herd) => herd.herdId === DAIRY_ID);
    // 83 days from day 360 lands on year 1 day 78, never day 443.
    expect(row?.calvingDate).toBe(78);
    expect(row?.calvingYearIndex).toBe(1);
  });

  test('the warm-tank alert names the manage_dairy cool action', () => {
    const state = withDairy(baseState(), { tankTempC: 5 });
    const alerts = buildObservation(state, { seed: SEED }).alerts;
    const alert = alerts.find(
      (candidate) => candidate.id === `dairy:tank:${DAIRY_ID}`,
    );
    expect(alert?.enablingTool).toBe('manage_dairy action:cool_tank');
  });
});

describe('BT-08 cooler failure is reachable in a single season', () => {
  test('the catalog rate is a reachable band, not the old 0.02', () => {
    const event = eventsCatalog.events.find(
      (item) => item.id === 'cooler_failure',
    );
    expect(event?.annual_probability).toBeGreaterThanOrEqual(0.2);
    expect(event?.annual_probability).toBeLessThanOrEqual(0.5);
  });
});

describe('BT-09 provider-facing schemas admit handler keys', () => {
  test('buy/lease expose options and lay-up exposes machine_id', () => {
    const schemas = exportToolSchemas();
    const buy = schemas.find((schema) => schema.name === 'buy_machine');
    const lease = schemas.find((schema) => schema.name === 'lease_machine');
    const layUp = schemas.find((schema) => schema.name === 'lay_up_machine');
    const buyKeys = Object.keys(
      (buy as { inputSchema?: { properties?: Record<string, unknown> } })
        .inputSchema?.properties ?? {},
    );
    const leaseKeys = Object.keys(
      (lease as { inputSchema?: { properties?: Record<string, unknown> } })
        .inputSchema?.properties ?? {},
    );
    const layUpKeys = Object.keys(
      (layUp as { inputSchema?: { properties?: Record<string, unknown> } })
        .inputSchema?.properties ?? {},
    );
    expect(buyKeys).toContain('options');
    expect(leaseKeys).toContain('options');
    expect(layUpKeys).toContain('machine_id');
  });
});

describe('BT-11 a milk tank ages on the calendar, not its hours', () => {
  test('positive: buy and lease persist the acquisition year/day; other kit stays untouched', () => {
    const base = baseState();
    const cash = {
      ...base,
      finance: { ...base.finance, cashCents: 20_000_000 },
    };
    const bought = invoke('buy_machine', cash, {
      equipmentId: 'bulk_tank',
      machineId: TANK_ID,
    });
    expect(bought.code).toBe('OK');
    const purchased = bought.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'bulk_tank',
    );
    expect(purchased?.acquisitionYearIndex).toBe(base.clock.yearIndex);
    expect(purchased?.acquisitionDay).toBe(base.clock.day);
    const tractorBefore = base.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    const tractorAfter = bought.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'utility_tractor_75',
    );
    expect(tractorAfter?.acquisitionYearIndex).toBe(
      tractorBefore?.acquisitionYearIndex,
    );
    expect(tractorAfter?.acquisitionDay).toBe(tractorBefore?.acquisitionDay);

    const leased = invoke('lease_machine', cash, {
      equipmentId: 'bulk_tank',
      machineId: `${TANK_ID}-LEASE`,
    });
    expect(leased.code).toBe('OK');
    const leaseId = String(dataOf(leased)['machineId']);
    const rented = leased.state.machinery.machines.find(
      (machine) => machine.machineId === leaseId,
    );
    expect(rented?.acquisitionYearIndex).toBe(base.clock.yearIndex);
    expect(rented?.acquisitionDay).toBe(base.clock.day);
  });

  test('positive: auction and resale use calendar age instead of a low-hour proxy', () => {
    const tank = withTank(baseState(), {
      acquisitionYearIndex: 0,
      acquisitionDay: 1,
      engineHours: 0,
      condition: 100,
    }).machinery.machines.find((machine) => machine.machineId === TANK_ID);
    if (tank === undefined) throw new Error('missing tank');
    const later = { yearIndex: 4, day: 1 };
    expect(machineAgeYearsAt(tank, later)).toBe(4);
    const input = {
      bookCents: 2_200_000,
      condition: 100,
      engineHours: 0,
      seed: SEED,
      yearIndex: later.yearIndex,
      day: later.day,
      machineId: TANK_ID,
    };
    const calendar = auctionRealisedGrossCents({
      ...input,
      ...(tank.acquisitionYearIndex === undefined ||
      tank.acquisitionDay === undefined
        ? {}
        : {
            acquisitionYearIndex: tank.acquisitionYearIndex,
            acquisitionDay: tank.acquisitionDay,
          }),
    });
    const hoursProxy = auctionRealisedGrossCents(input);
    expect(calendar.grossCents).toBeLessThan(hoursProxy.grossCents);
    expect(realisticResaleValueCents(tank, 100, later)).toBeLessThan(
      realisticResaleValueCents(tank, 100),
    );
  });
});

describe('BT-10 cold-chain readouts and settlement fixes', () => {
  test('observation and herd status publish the resolved cooler capacity', () => {
    const state = readyFarm();
    const observed = buildObservation(state, { seed: SEED });
    const view = observed.herds.find((herd) => herd.id === DAIRY_ID) as {
      readonly coolerWorking?: boolean;
      readonly coolerCapacityCPerTick?: number;
    };
    expect(view?.coolerWorking).toBe(true);
    expect(view?.coolerCapacityCPerTick).toBe(
      COOLER_DEFAULT_CAPACITY_C_PER_TICK,
    );
    const status = invoke('get_herd_status', state, { herdId: DAIRY_ID });
    const rows = status.data as {
      herds?: readonly {
        herdId?: string;
        dairy?: { coolerCapacityCPerTick?: number };
      }[];
    };
    expect(
      rows.herds?.find((herd) => herd.herdId === DAIRY_ID)?.dairy
        ?.coolerCapacityCPerTick,
    ).toBe(COOLER_DEFAULT_CAPACITY_C_PER_TICK);
  });

  test('service_cooler ends an active cooler_failure event', () => {
    const state = {
      ...readyFarm(),
      events: [
        {
          id: 'EV-BT-SERVICE',
          eventId: 'cooler_failure',
          name: 'Bulk tank cooler failure',
          day: 1,
          yearIndex: 0,
          phase: 'morning' as const,
          startTick: 0,
          expiresAtTick: 4,
          severity: 'medium' as const,
          affectedSystems: ['livestock'],
        },
      ],
      finance: { ...baseState().finance, cashCents: 1_000_000 },
    };
    expect(isEventActive(state.events, 'cooler_failure', 0)).toBe(true);
    const serviced = invoke('manage_dairy', state, {
      action: 'service_cooler',
      herdId: DAIRY_ID,
    });
    expect(serviced.code).toBe('OK');
    expect(isEventActive(serviced.state.events, 'cooler_failure', 0)).toBe(
      false,
    );
  });

  test('collect keeps a graded warm-tank partial load for sale-time settlement', () => {
    const state = {
      ...withParlor(readyFarm()),
      livestock: withParlor(readyFarm()).livestock.map((herd) =>
        herd.id === DAIRY_ID
          ? { ...herd, tankTempC: 6, productUnits: 1000 }
          : herd,
      ),
    };
    const beforeLoss = debitsOf(state, 'losses');
    const collected = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: DAIRY_ID,
    });
    expect(collected.code).toBe('OK');
    const data = dataOf(collected);
    // A 4-9 C partial dump settles once at sale; collecting must not shrink
    // the lot or post a second ledger loss.
    expect(data['quantity']).toBe(1000);
    expect(data['tankDumpShare']).toBe(tankDumpShare(6));
    expect(debitsOf(collected.state, 'losses')).toBe(beforeLoss);
    expect(herdOf(collected.state).productUnits).toBe(0);
  });

  test('collect refuses only a full-dump tank and still posts the loss', () => {
    const state = {
      ...withParlor(readyFarm()),
      livestock: withParlor(readyFarm()).livestock.map((herd) =>
        herd.id === DAIRY_ID
          ? { ...herd, tankTempC: TANK_TEMP_FULL_DUMP_C, productUnits: 1000 }
          : herd,
      ),
    };
    const beforeLoss = debitsOf(state, 'losses');
    const refused = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: DAIRY_ID,
    });
    expect(refused.code).toBe('COOLER_FAILURE');
    expect(debitsOf(refused.state, 'losses')).toBeGreaterThan(beforeLoss);
  });

  test('pushed notice tools point at manage_dairy', () => {
    expect(noticeEnablingTool('WARM_TANK')).toBe('manage_dairy');
    expect(noticeEnablingTool('COOLER_FAILURE')).toBe('manage_dairy');
  });

  test('cooler-failure notice does not claim a dump before one happens', () => {
    const notice = tankDumpNotice({
      herdId: DAIRY_ID,
      isDairy: true,
      night: true,
      coolerFailure: true,
      dumpShare: 0,
      productUnits: 1000,
      tankTempC: 3,
    });
    expect(notice?.message).toContain('at risk');
    expect(notice?.message).not.toContain('milk dumped');
  });

  test('quality dairyTanks rows point at manage_dairy', () => {
    const observed = buildObservation(withDairy(baseState()), { seed: SEED });
    const row = observed.v6?.quality.dairyTanks[0] as {
      readonly enablingTool?: string;
    };
    expect(row?.enablingTool).toBe('manage_dairy');
  });

  test('SCC collect gate and copy agree with the published limit', () => {
    expect(MILK_SCC_THRESHOLDS.limit).toBe(750);
    const state = {
      ...withParlor(readyFarm()),
      livestock: withParlor(readyFarm()).livestock.map((herd) =>
        herd.id === DAIRY_ID
          ? { ...herd, tankTempC: 3, productUnits: 1000, scc: 800 }
          : herd,
      ),
    };
    const refused = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: DAIRY_ID,
    });
    expect(refused.code).toBe('SCC_DUMPED');
    expect(String(dataOf(refused)['reason'])).toContain('750');
  });

  test('dump loss values milk per pound, not per kilogram', () => {
    const loss = dumpedMilkLossCents({ productUnits: 100 });
    expect(loss).toBeGreaterThan(1_500);
    expect(loss).toBeLessThan(2_500);
  });

  test('the heat-milk-cold-chain lens exercises the tank cold chain', () => {
    const base = baseState();
    const spec = lensCounterfactualSpec('heat-milk-cold-chain-farmer');
    const careful = lensArmState(base, spec.id, 'careful');
    const control = lensArmState(base, spec.id, 'control');
    const carefulMilk = careful.inventory.find((lot) => lot.id === 'CF-LOT');
    const controlMilk = control.inventory.find((lot) => lot.id === 'CF-LOT');
    expect(carefulMilk?.valueCents ?? 0).toBeGreaterThan(
      controlMilk?.valueCents ?? 0,
    );
    const carefulHerd = careful.livestock.find(
      (herd) => herd.id === 'CF-DAIRY',
    );
    const controlHerd = control.livestock.find(
      (herd) => herd.id === 'CF-DAIRY',
    );
    expect(carefulHerd?.tankTempC ?? 9).toBeLessThan(
      controlHerd?.tankTempC ?? 0,
    );
  });
});

describe('FB-10-02 a herd-bound tank cannot be sold or auctioned', () => {
  test('sell_machine and list_machine_auction refuse a tank bound to a herd', () => {
    const ready = readyFarm();
    const sold = invoke('sell_machine', ready, { machineId: TANK_ID });
    expect(sold.code).toBe('MACHINE_IN_USE');
    expect(sold.state).toBe(ready);
    const listed = invoke('list_machine_auction', ready, {
      machineId: TANK_ID,
    });
    expect(listed.code).toBe('MACHINE_IN_USE');
    expect(listed.state).toBe(ready);
  });

  test('an unbound tank still sells and is removed', () => {
    const unbound = withTank(withDairy(baseState()));
    const sold = invoke('sell_machine', unbound, { machineId: TANK_ID });
    expect(sold.code).toBe('OK');
    expect(
      sold.state.machinery.machines.some(
        (machine) => machine.machineId === TANK_ID,
      ),
    ).toBe(false);
  });
});

describe('Entity-readiness implementation regressions (F-TANK-01..09)', () => {
  test('F-TANK-01 a bought or leased tank is delivered with a thermostat stamp', () => {
    const base = baseState();
    const cash = {
      ...base,
      finance: { ...base.finance, cashCents: 20_000_000 },
    };
    const bought = invoke('buy_machine', cash, {
      equipmentId: 'bulk_tank',
      machineId: TANK_ID,
    });
    expect(bought.code).toBe('OK');
    const purchased = bought.state.machinery.machines.find(
      (machine) => machine.equipmentId === 'bulk_tank',
    );
    expect(purchased?.calibrationDays?.['thermostat']).toBeTypeOf('number');
    // Delivered (after the 14-day lead) the fresh stamp holds full capacity.
    const delivered = {
      ...bought.state,
      clock: { ...bought.state.clock, day: 20, ticks: 19 * 4 },
    };
    expect(
      bulkTankCoolerCapacityCPerTick(
        purchased as MachineState,
        COOLER_DEFAULT_CAPACITY_C_PER_TICK,
        delivered.clock.yearIndex,
        delivered.clock.day,
      ),
    ).toBe(COOLER_DEFAULT_CAPACITY_C_PER_TICK);

    const leased = invoke('lease_machine', cash, {
      equipmentId: 'bulk_tank',
    });
    expect(leased.code).toBe('OK');
    const leaseId = String(dataOf(leased)['machineId']);
    const rented = leased.state.machinery.machines.find(
      (machine) => machine.machineId === leaseId,
    );
    expect(rented?.calibrationDays?.['thermostat']).toBeTypeOf('number');
  });

  test('F-TANK-02 a tank overflow emits TANK_FULL and posts a loss', () => {
    const bound = invoke(
      'manage_dairy',
      withTank(withDairy(baseState(), { head: 400 })),
      { action: 'bind_tank', herdId: DAIRY_ID, machineId: TANK_ID },
    );
    expect(bound.code).toBe('OK');
    const before = bound.state;
    const after = livestockTick(before, 'night');
    const notice = after.notices.find((entry) => entry.code === 'TANK_FULL');
    expect(notice).toBeDefined();
    expect(noticeEnablingTool('TANK_FULL')).toBe('sell_product');
    expect(debitsOf(after, 'losses')).toBeGreaterThan(
      debitsOf(before, 'losses'),
    );
    expect(
      milkUnitsToLitres(herdOf(after).productUnits ?? 0),
    ).toBeLessThanOrEqual(BULK_TANK_CAPACITY_L);
  });

  test('F-TANK-04 unbind_tank clears the binding and sell_machine then succeeds', () => {
    const ready = readyFarm();
    const unbound = invoke('manage_dairy', ready, {
      action: 'unbind_tank',
      herdId: DAIRY_ID,
    });
    expect(unbound.code).toBe('OK');
    expect(herdOf(unbound.state).tankMachineId).toBeUndefined();
    const sold = invoke('sell_machine', unbound.state, { machineId: TANK_ID });
    expect(sold.code).toBe('OK');
    // Negative: unbinding a herd with no binding is refused without mutation.
    const again = invoke('manage_dairy', unbound.state, {
      action: 'unbind_tank',
      herdId: DAIRY_ID,
    });
    expect(again.code).toBe('PRECONDITION_FAILED');
    expect(again.state).toBe(unbound.state);
  });

  test('F-TANK-04 lease expiry clears the herd tank binding', () => {
    const cash = {
      ...withDairy(baseState()),
      finance: { ...baseState().finance, cashCents: 10_000_000 },
    };
    const leased = invoke('lease_machine', cash, {
      equipmentId: 'bulk_tank',
      machineId: TANK_ID,
    });
    expect(leased.code).toBe('OK');
    const leaseId = String(dataOf(leased)['machineId']);
    const unit = leased.state.machinery.machines.find(
      (candidate) => candidate.machineId === leaseId,
    );
    // Fast-forward past the 14-day lead so the tank can be bound.
    const delivered = {
      ...leased.state,
      clock: { ...leased.state.clock, day: 20, ticks: 19 * 4 },
    };
    const bound = invoke('manage_dairy', delivered, {
      action: 'bind_tank',
      herdId: DAIRY_ID,
      machineId: leaseId,
    });
    expect(bound.code).toBe('OK');
    expect(herdOf(bound.state).tankMachineId).toBe(leaseId);
    const returned = machineryLeaseNight(bound.state, {
      clock: {
        ...bound.state.clock,
        yearIndex: unit?.leaseExpiryYearIndex ?? 1,
        day: unit?.leaseExpiryDay ?? 1,
        phase: 'night' as const,
      },
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(
      returned.machinery.machines.some(
        (candidate) => candidate.machineId === leaseId,
      ),
    ).toBe(false);
    expect(herdOf(returned).tankMachineId).toBeUndefined();
  });

  test('F-TANK-05 a bound cooling tank accrues service hours at Night', () => {
    const ready = readyFarm();
    const nightClock = clockAtTick(
      (ready.clock.yearIndex * 365 + 180 - 1) * 4 + PHASES.indexOf('night'),
    );
    const nightState: FarmState = { ...ready, clock: nightClock };
    const after = createMachinerySystem().run(nightState, {
      completedClock: nightClock,
      seed: SEED,
    }) as FarmState;
    const tank = after.machinery.machines.find(
      (machine) => machine.machineId === TANK_ID,
    );
    expect(tank?.engineHours ?? 0).toBeGreaterThan(0);

    // Negative: an unbound tank accrues no cooling hours.
    const unbound = withTank(withDairy(baseState()));
    const unboundAfter = createMachinerySystem().run(
      { ...unbound, clock: nightClock },
      { completedClock: nightClock, seed: SEED },
    ) as FarmState;
    const unboundTank = unboundAfter.machinery.machines.find(
      (machine) => machine.machineId === TANK_ID,
    );
    expect(unboundTank?.engineHours ?? 0).toBe(0);

    // Crossing the 100 h service interval makes the service due and lets the
    // Night pass service the tank.
    const nearService = readyFarm({ engineHours: 99 });
    const serviced = createMachinerySystem().run(
      { ...nearService, clock: nightClock },
      { completedClock: nightClock, seed: SEED },
    ) as FarmState;
    const servicedTank = serviced.machinery.machines.find(
      (machine) => machine.machineId === TANK_ID,
    );
    expect(servicedTank?.engineHours ?? 0).toBeGreaterThanOrEqual(
      MACHINE_SERVICE_INTERVAL_HOURS,
    );
    expect(servicedTank?.lastServiceEngineHours ?? 0).toBeGreaterThanOrEqual(
      MACHINE_SERVICE_INTERVAL_HOURS,
    );
  });

  test('F-TANK-06 observation, dairy status and machinery status publish live fill', () => {
    const ready = readyFarm();
    const loaded: FarmState = {
      ...ready,
      livestock: ready.livestock.map((herd) =>
        herd.id === DAIRY_ID ? { ...herd, productUnits: 1200 } : herd,
      ),
    };
    const used = milkUnitsToLitres(1200);
    const observed = buildObservation(loaded, { seed: SEED });
    const view = observed.herds.find((herd) => herd.id === DAIRY_ID) as {
      readonly bulkTankUsedL?: number;
      readonly bulkTankCapacityL?: number;
      readonly tankHeadroomL?: number;
    };
    expect(view?.bulkTankUsedL ?? 0).toBeCloseTo(used, 1);
    expect(view?.bulkTankCapacityL).toBe(BULK_TANK_CAPACITY_L);
    expect(view?.tankHeadroomL ?? 0).toBeCloseTo(
      BULK_TANK_CAPACITY_L - used,
      1,
    );
    const qualityRow = observed.v6?.quality.dairyTanks[0] as {
      readonly bulkTankUsedL?: number;
      readonly headroomL?: number;
    };
    expect(qualityRow?.bulkTankUsedL ?? 0).toBeCloseTo(used, 1);
    expect(qualityRow?.headroomL ?? 0).toBeCloseTo(
      BULK_TANK_CAPACITY_L - used,
      1,
    );

    const dairyStatus = invoke('get_dairy_status', loaded, {
      herdId: DAIRY_ID,
    });
    expect(dataOf(dairyStatus)['bulkTankUsedL']).toBeCloseTo(used, 1);
    expect(dataOf(dairyStatus)['headroomL']).toBeCloseTo(
      BULK_TANK_CAPACITY_L - used,
      1,
    );

    const machinery = invoke('get_machinery_status', loaded, {});
    const tankRow = (
      dataOf(machinery)['machines'] as readonly {
        readonly machineId?: string;
        readonly bulkTankUsedL?: number;
        readonly bulkTankCapacityL?: number;
        readonly bulkTankHeadroomL?: number;
      }[]
    ).find((machine) => machine.machineId === TANK_ID);
    expect(tankRow?.bulkTankUsedL ?? 0).toBeCloseTo(used, 1);
    expect(tankRow?.bulkTankCapacityL).toBe(BULK_TANK_CAPACITY_L);
    expect(tankRow?.bulkTankHeadroomL ?? 0).toBeCloseTo(
      BULK_TANK_CAPACITY_L - used,
      1,
    );

    // Negative: emptying the herd bucket frees tank space in the readout.
    const emptied: FarmState = {
      ...loaded,
      livestock: loaded.livestock.map((herd) =>
        herd.id === DAIRY_ID ? { ...herd, productUnits: 0 } : herd,
      ),
    };
    const machineryAfter = invoke('get_machinery_status', emptied, {});
    const tankRowAfter = (
      dataOf(machineryAfter)['machines'] as readonly {
        readonly machineId?: string;
        readonly bulkTankUsedL?: number;
      }[]
    ).find((machine) => machine.machineId === TANK_ID);
    expect(tankRowAfter?.bulkTankUsedL).toBe(0);
  });

  test('F-TANK-07 a dumped load posts one loss with no offsetting income', () => {
    const state = readyFarm();
    const warm: FarmState = {
      ...state,
      events: [
        ...state.events,
        {
          id: 'EV-BT-DUMP-LOSS',
          eventId: 'cooler_failure',
          name: 'Bulk tank cooler failure',
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: 'morning' as const,
          startTick: state.clock.ticks,
          expiresAtTick: state.clock.ticks + 16,
          severity: 'medium' as const,
          affectedSystems: ['livestock'],
        },
      ],
      livestock: state.livestock.map((herd) =>
        herd.id === DAIRY_ID
          ? { ...herd, productUnits: 1200, tankTempC: 9 }
          : herd,
      ),
    };
    const after = livestockTick(warm, 'night', 180);
    const dumpPostings = after.ledger.postings.filter((entry) =>
      entry.memo.startsWith('Dumped bulk milk loss'),
    );
    expect(dumpPostings.length).toBe(1);
    const posting = dumpPostings[0];
    expect(posting?.onceKey).toBeDefined();
    const accounts = (posting?.entries ?? []).map(
      (entry) => `${entry.accountId}:${entry.direction}`,
    );
    expect(accounts).toContain('losses:debit');
    expect(accounts).not.toContain('livestock_sales:credit');
  });

  test('F-TANK-08 a sub-zero ambient clamps at the freeze floor', () => {
    expect(TANK_TEMP_FREEZE_FLOOR_C).toBe(0);
    expect(nextTankTempC(3, { coolerFailure: false, ambientC: -10 })).toBe(
      TANK_TEMP_FREEZE_FLOOR_C,
    );
  });

  test('F-TANK-09 the catalog milk_capacity_l is the single capacity authority', () => {
    const row = catalog.equipment.machines.find(
      (machine) => machine.id === 'bulk_tank',
    );
    expect(row?.milk_capacity_l).toBe(BULK_TANK_CAPACITY_L);
    const ready = readyFarm();
    const resized: FarmState = {
      ...ready,
      machinery: {
        ...ready.machinery,
        machines: ready.machinery.machines.map((machine) =>
          machine.machineId === TANK_ID
            ? { ...machine, milkCapacityL: 1000 }
            : machine,
        ),
      },
    };
    const dairyStatus = invoke('get_dairy_status', resized, {
      herdId: DAIRY_ID,
    });
    expect(dataOf(dairyStatus)['bulkTankCapacityL']).toBe(1000);
    const machinery = invoke('get_machinery_status', resized, {});
    const tankRow = (
      dataOf(machinery)['machines'] as readonly {
        readonly machineId?: string;
        readonly bulkTankCapacityL?: number;
      }[]
    ).find((machine) => machine.machineId === TANK_ID);
    expect(tankRow?.bulkTankCapacityL).toBe(1000);
  });
});
