/** NEW-01 regressions: parlor capacity is released after every milking round. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-parlor-sessions]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-parlor-sessions';
const HERD_ID = 'H-D01';
const PARLOR_ID = 'M-PARLOR';
const STALLS = 6;
const HERD_HEAD = 18;
const ROUND_MILK_UNITS = 50;

function starter(): FarmState {
  return buildStartingState(catalog);
}

function parlor(overrides: Partial<MachineState> = {}): MachineState {
  return {
    machineId: PARLOR_ID,
    equipmentId: 'milking_parlor',
    condition: 100,
    engineHours: 0,
    lastServiceEngineHours: 0,
    resaleValueCents: 9_000_000,
    fullConditionValueCents: 9_000_000,
    purchaseCostCents: 9_000_000,
    parlorStalls: STALLS,
    ...overrides,
  };
}

function cowIds(count: number): readonly string[] {
  return Array.from({ length: count }, (_, index) => `A-${index + 1}`);
}

function herd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: HERD_ID,
    speciesId: 'dairy_cow',
    head: HERD_HEAD,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: ROUND_MILK_UNITS,
    manureKg: 0,
    lactationDay: 150,
    scc: 100,
    mastitis: 0,
    // Three rounds of six in one day is a 3x cadence; the cadence cap now
    // refuses a fourth round on the same day.
    milkingsPerDay: 3,
    housing: 'confined',
    individuals: cowIds(HERD_HEAD).map((id) => ({ id, herdId: HERD_ID })),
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

function collect(state: FarmState, args: Record<string, unknown> = {}) {
  return invoke('manage_livestock', state, {
    action: 'collect',
    product: 'milk',
    herdId: HERD_ID,
    ...args,
  });
}

function parlorAfter(state: FarmState): MachineState | undefined {
  return state.machinery.machines.find(
    (machine) => machine.machineId === PARLOR_ID,
  );
}

/**
 * Prepares the next round: milk accrues again between milkings, and a parlor
 * that broke down mid-round is replaced so the breakdown roll cannot mask the
 * session-release assertion already made for the completed round.
 */
function nextRound(state: FarmState): FarmState {
  const machines = state.machinery.machines.map((machine) =>
    machine.machineId === PARLOR_ID && machine.outOfService === true
      ? parlor()
      : machine,
  );
  const livestock = state.livestock.map((entry) =>
    entry.id === HERD_ID ? { ...entry, productUnits: ROUND_MILK_UNITS } : entry,
  );
  return { ...state, machinery: { machines }, livestock };
}

describe('NEW-01 parlor session release', () => {
  test('positive: an 18-cow herd is milked across three rounds of six in one day', () => {
    const start = withParlor();
    const day = start.clock.day;
    const ids = cowIds(HERD_HEAD);
    let state = start;
    for (let offset = 0; offset < ids.length; offset += STALLS) {
      const batch = ids.slice(offset, offset + STALLS);
      const result = collect(state, { animalIds: batch });
      expect(result.code).toBe('OK');
      expect(result.state.inventory.length).toBe(state.inventory.length + 1);
      const machine = parlorAfter(result.state);
      expect(machine?.parlorSessionCows).toBe(0);
      expect(machine?.parlorSessionDay).toBe(day);
      state = nextRound(result.state);
    }
    const herdAfter = state.livestock.find((entry) => entry.id === HERD_ID);
    const milked = (herdAfter?.individuals ?? []).filter(
      (cow) => cow.lastMilkedDay === day,
    );
    expect(milked.length).toBe(HERD_HEAD);
  });

  test('positive: a stale session stamp from a previous day does not block', () => {
    const base = starter();
    const state = withParlor({
      parlorSessionCows: STALLS,
      parlorSessionDay: base.clock.day - 1,
      parlorSessionYearIndex: base.clock.yearIndex,
    });
    expect(collect(state, { animalIds: ['A-1'] }).code).toBe('OK');
  });

  test('negative: one round cannot exceed the stall capacity', () => {
    const state = withParlor();
    const result = collect(state, { animalIds: cowIds(STALLS + 1) });
    expect(result.code).toBe('PARLOR_OVER_CAPACITY');
    expect(result.data).toMatchObject({
      stalls: STALLS,
      requestedCows: STALLS + 1,
    });
    expect(result.state).toBe(state);
  });

  test('positive: the owner milks when hired hands exist but no milker is ready', () => {
    const base = withParlor();
    const state = {
      ...base,
      labour: {
        ...base.labour,
        workers: [
          ...(base.labour?.workers ?? []),
          {
            id: 'W-HAND',
            role: 'field',
            skill: 0.8,
            hourlyWageCents: 1800,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: base.labour?.wagesPayableCents ?? 0,
      },
    };
    const result = collect(state, { animalIds: ['A-1'] });
    expect(result.code).toBe('OK');
  });

  test('negative: a persisted full session is never exceeded', () => {
    const base = starter();
    const state = withParlor({
      parlorSessionCows: STALLS,
      parlorSessionDay: base.clock.day,
      parlorSessionYearIndex: base.clock.yearIndex,
    });
    const result = collect(state, { animalIds: ['A-1'] });
    expect(result.code).toBe('PARLOR_BUSY');
    expect(result.data).toMatchObject({
      cowsInSession: STALLS,
      stalls: STALLS,
      enablingTool: 'advance_one_day',
    });
    expect(result.state).toBe(state);
  });

  test('negative: an out-of-service or laid-up parlor still refuses', () => {
    const cases: readonly Partial<MachineState>[] = [
      { outOfService: true },
      { laidUp: true, layUpYearIndex: 0 },
      { condition: 10 },
    ];
    for (const overrides of cases) {
      const state = withParlor(overrides);
      const result = collect(state, { animalIds: ['A-1'] });
      expect(result.code).toBe('MACHINE_OUT_OF_SERVICE');
      expect(result.data).toMatchObject({
        machineId: PARLOR_ID,
        enablingTool: 'repair_machine',
      });
      expect(result.state).toBe(state);
    }
  });
});
