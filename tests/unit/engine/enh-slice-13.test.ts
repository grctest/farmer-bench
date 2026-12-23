/** Cold-start machinery slice: cold uplift, status risk, winterising and tankless refusal. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { ppeHazardFactor } from '../../../src/farmbench/engine/labour-compliance.ts';
import {
  breakdownHazard,
  coldStartFailureRisk,
  dayOrdinal,
  isFreezingSeason,
  machineBreakdownProbability,
  rollBreakdown,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-13]]
const catalog = await loadCatalogBundle();

/** Mean daily temperature the freezing predicate consumes for a seed. */
function meanTemperatureC(state: FarmState, seed: string): number {
  const weather = weatherForRunDay({
    seed,
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  return (weather.tMinC + weather.tMaxC) / 2;
}

/** First seed whose weather freezes on the fixture's clock day. */
function freezingSeed(state: FarmState): string {
  for (let index = 0; index < 100; index += 1) {
    const seed = `slice13-freeze-${index}`;
    if (isFreezingSeason(state.clock.day, meanTemperatureC(state, seed))) {
      return seed;
    }
  }
  throw new Error('no freezing seed found for the fixture clock day');
}

/** Invokes a tool directly with the shared catalog and a stable seed. */
function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed: string,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool is missing`);
  return tool.invoke(state, args, { catalog, seed });
}

/** One machine row from `get_machinery_status`. */
function statusRow(
  state: FarmState,
  seed: string,
  machineId: string,
): Record<string, unknown> {
  const result = invoke('get_machinery_status', state, {}, seed);
  const data = result.data as {
    readonly machines?: readonly Record<string, unknown>[];
  };
  const row = data.machines?.find((entry) => entry['machineId'] === machineId);
  if (row === undefined) throw new Error('machine status row is missing');
  return row;
}

/** Replaces one machine in the fleet. */
function withMachine(
  state: FarmState,
  machineId: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === machineId
          ? ({ ...machine, ...patch } as unknown as typeof machine)
          : machine,
      ),
    },
  };
}

/** Opening state plus one bound work order for the first field. */
function workingFixture(): {
  readonly state: FarmState;
  readonly order: ReturnType<typeof createWorkOrder>;
  readonly machineId: string;
} {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  const machine = base.machinery.machines[0];
  if (field === undefined || machine === undefined) {
    throw new Error('starting farm is missing machinery fixtures');
  }
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  const order = createWorkOrder({
    id: 'WO-SLICE13',
    operation: 'till',
    fieldId: field.id,
    acres: field.acres,
    plan,
    createdTick: base.clock.ticks,
  });
  return { state: base, order, machineId: machine.machineId };
}

describe('cold-start uplift applies outside the fuel regime', () => {
  test('a tankless implement keeps the cold risk it computed', () => {
    expect(
      machineBreakdownProbability(0.05, {
        inRegime: false,
        neglectUplift: 0,
        coldRisk: 0.25,
      }),
    ).toBeCloseTo(0.3);
  });

  test('neglect stays gated on the fuel/calibration regime', () => {
    expect(
      machineBreakdownProbability(0.1, {
        inRegime: false,
        neglectUplift: 0.2,
        coldRisk: 0,
      }),
    ).toBe(0.1);
    expect(
      machineBreakdownProbability(0.1, {
        inRegime: true,
        neglectUplift: 0.2,
        coldRisk: 0,
      }),
    ).toBeCloseTo(0.3);
  });

  test('winter diesel carries no cold uplift', () => {
    expect(
      machineBreakdownProbability(0.1, {
        inRegime: false,
        neglectUplift: 0,
        coldRisk: coldStartFailureRisk(true, true),
      }),
    ).toBe(0.1);
  });

  test('the combined cap still bounds stacked uplifts', () => {
    expect(
      machineBreakdownProbability(0.5, {
        inRegime: true,
        neglectUplift: 0.3,
        coldRisk: 0.25,
      }),
    ).toBe(0.6);
  });

  test('the wear pass rolls the cold uplift for a tankless implement', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const machine = base.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('starting farm is missing machinery fixtures');
    }
    const {
      fuelTankL: _fuelTankL,
      fuelCapacityL: _fuelCapacityL,
      calibrationDays: _calibrationDays,
      ...tanklessMachine
    } = machine;
    const synthetic = {
      ...tanklessMachine,
      winterExposureEligible: true,
      winterDiesel: false,
      condition: 100,
      engineHours: 0,
    };
    const clock = { ...base.clock, day: 100 };
    const order = {
      ...createWorkOrder({
        id: 'WO-SLICE13-COLD',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan: planOperation(
          { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
          { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
        ),
        createdTick: clock.ticks,
      }),
      machineId: synthetic.machineId,
      lastProgressTick: clock.ticks,
      lastProgressHours: 1,
    };
    const baseProbability =
      breakdownHazard(synthetic, 1) * ppeHazardFactor(base);
    let seed: string | undefined;
    for (let index = 0; index < 500 && seed === undefined; index += 1) {
      const candidate = `slice13-breakdown-${index}`;
      const cold = rollBreakdown(
        candidate,
        clock.day,
        clock.phase,
        synthetic.machineId,
        Math.min(0.6, baseProbability + 0.25),
        clock.yearIndex,
      );
      const warm = rollBreakdown(
        candidate,
        clock.day,
        clock.phase,
        synthetic.machineId,
        baseProbability,
        clock.yearIndex,
      );
      if (cold && !warm) seed = candidate;
    }
    if (seed === undefined) throw new Error('no discriminating seed');
    const stage = (temperatureC: number): FarmState => ({
      ...base,
      clock,
      fields: [{ ...field, soil: { ...field.soil, temperatureC } }],
      machinery: { machines: [synthetic] },
      workOrders: [order],
    });
    const coldRun = createMachinerySystem().run(stage(-5), {
      completedClock: clock,
      seed,
    });
    expect(coldRun.machinery.machines[0]?.outOfService).toBe(true);
    const warmRun = createMachinerySystem().run(stage(20), {
      completedClock: clock,
      seed,
    });
    expect(warmRun.machinery.machines[0]?.outOfService).not.toBe(true);
  });
});

describe('cold-start binding refusal needs an onboard tank', () => {
  test('a tankless implement is not refused in a freeze', () => {
    const { state, order, machineId } = workingFixture();
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (machine === undefined) throw new Error('missing machine');
    const staged: FarmState = {
      ...state,
      clock: { ...state.clock, day: 10 },
      fields: state.fields.map((field) => ({
        ...field,
        soil: { ...field.soil, temperatureC: -5 },
      })),
    };
    const { fuelTankL: _tank, ...noTank } = machine;
    const verdict = machineCapabilityVerdict(staged, order, {
      ...noTank,
      winterDiesel: false,
    });
    expect(verdict.ok).toBe(true);
  });

  test('a tractor with summer diesel is still refused in a freeze', () => {
    const { state, order, machineId } = workingFixture();
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (machine === undefined) throw new Error('missing machine');
    const staged: FarmState = {
      ...state,
      clock: { ...state.clock, day: 10 },
      fields: state.fields.map((field) => ({
        ...field,
        soil: { ...field.soil, temperatureC: -5 },
      })),
    };
    const verdict = machineCapabilityVerdict(staged, order, {
      ...machine,
      fuelTankL: 100,
      winterDiesel: false,
    });
    expect(verdict.code).toBe('COLD_START_REFUSED');
  });

  test('a winterised tractor passes the cold gate', () => {
    const { state, order, machineId } = workingFixture();
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    if (machine === undefined) throw new Error('missing machine');
    const staged: FarmState = {
      ...state,
      clock: { ...state.clock, day: 10 },
      fields: state.fields.map((field) => ({
        ...field,
        soil: { ...field.soil, temperatureC: -5 },
      })),
    };
    const verdict = machineCapabilityVerdict(staged, order, {
      ...machine,
      fuelTankL: 100,
      winterDiesel: true,
    });
    expect(verdict.ok).toBe(true);
  });
});

describe('get_machinery_status reports the current cold risk', () => {
  test('a tankless eligible implement reports water-freeze risk', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = { ...base, clock: { ...base.clock, day: 1 } };
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const seed = freezingSeed(state);
    const staged = withMachine(state, machine.machineId, {
      fuelTankL: undefined,
      winterExposureEligible: true,
      coldStartRiskPct: 25,
    });
    expect(statusRow(staged, seed, machine.machineId)['coldStartRiskPct']).toBe(
      25,
    );
  });

  test('a tankless ineligible implement reports null', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = { ...base, clock: { ...base.clock, day: 1 } };
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const seed = freezingSeed(state);
    const staged = withMachine(state, machine.machineId, {
      fuelTankL: undefined,
      winterExposureEligible: false,
    });
    expect(
      statusRow(staged, seed, machine.machineId)['coldStartRiskPct'],
    ).toBeNull();
  });

  test('a persisted risk is not trusted over the current fuel grade', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = { ...base, clock: { ...base.clock, day: 1 } };
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const seed = freezingSeed(state);
    const winterised = withMachine(state, machine.machineId, {
      fuelTankL: 100,
      winterDiesel: true,
      coldStartRiskPct: 25,
    });
    expect(
      statusRow(winterised, seed, machine.machineId)['coldStartRiskPct'],
    ).toBe(0);
    const summer = withMachine(state, machine.machineId, {
      fuelTankL: 100,
      winterDiesel: false,
      coldStartRiskPct: 0,
    });
    expect(statusRow(summer, seed, machine.machineId)['coldStartRiskPct']).toBe(
      25,
    );
  });

  test('a warm day reports no fuel-start risk', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = { ...base, clock: { ...base.clock, day: 180 } };
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const seed = 'slice13-warm-status';
    const freezing = isFreezingSeason(
      state.clock.day,
      meanTemperatureC(state, seed),
    );
    const summer = withMachine(state, machine.machineId, {
      fuelTankL: 100,
      winterDiesel: false,
      coldStartRiskPct: 0,
    });
    expect(statusRow(summer, seed, machine.machineId)['coldStartRiskPct']).toBe(
      coldStartFailureRisk(false, freezing) * 100,
    );
  });
});

describe('get_machinery_status projects calibration due/overdue', () => {
  interface CalibrationRow {
    readonly kind: string;
    readonly lastCalibratedDay: number | null;
    readonly dueDay: number | null;
    readonly overdueDays: number | null;
    readonly overdue: boolean;
  }
  interface CalibrationView {
    readonly rows: readonly CalibrationRow[];
    readonly overdueKinds: readonly string[];
  }
  const calibrationOf = (row: Record<string, unknown>): CalibrationView =>
    row['calibration'] as CalibrationView;

  test('a never-calibrated machine is overdue per applicable kind and a fresh stamp clears it', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = { ...base, clock: { ...base.clock, day: 1 } };
    const seed = 'slice13-calibration';
    const target = state.machinery.machines
      .map((machine) => ({
        machine,
        calibration: calibrationOf(statusRow(state, seed, machine.machineId)),
      }))
      .find((entry) => entry.calibration.rows.length > 0);
    if (target === undefined) throw new Error('no calibratable machine');
    // No stamp means never calibrated: the debit bites, so every applicable
    // kind reads overdue with no due day rather than a silent zero.
    for (const row of target.calibration.rows) {
      expect(row.lastCalibratedDay).toBeNull();
      expect(row.dueDay).toBeNull();
      expect(row.overdueDays).toBeNull();
      expect(row.overdue).toBe(true);
    }
    const kind = target.calibration.rows[0]?.kind;
    if (kind === undefined) throw new Error('missing calibration kind');
    const today = dayOrdinal(state.clock.yearIndex, state.clock.day);
    const staged = withMachine(state, target.machine.machineId, {
      calibrationDays: { [kind]: today },
    });
    const after = calibrationOf(statusRow(staged, seed, target.machine.machineId));
    expect(after.overdueKinds).not.toContain(kind);
    expect(after.rows.find((row) => row.kind === kind)?.lastCalibratedDay).toBe(
      today,
    );
  });
});

describe('winterising and season exit clear the persisted risk', () => {
  test('refuelling a winter-grade lot clears the stamped risk', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines.find(
      (candidate) => candidate.fuelCapacityL !== undefined,
    );
    if (machine === undefined) throw new Error('missing fuelled machine');
    const state: FarmState = {
      ...base,
      inventory: base.inventory.map((lot) =>
        lot.productId === 'diesel'
          ? { ...lot, fuelGrade: 'winter' as const }
          : lot,
      ),
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, fuelTankL: 0, coldStartRiskPct: 25 }
            : candidate,
        ),
      },
    };
    const result = invoke(
      'refuel',
      state,
      { machineId: machine.machineId, litres: 50 },
      'slice13-refuel',
    );
    expect(result.code).toBe('OK');
    const after = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(after?.winterDiesel).toBe(true);
    expect(after?.coldStartRiskPct).toBe(0);
  });

  test('a warm Night clears a stale stamp', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const summer: FarmState = {
      ...base,
      clock: { ...base.clock, day: 180, phase: 'night' },
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, coldStartRiskPct: 25 }
            : candidate,
        ),
      },
    };
    const result = createMachinerySystem().run(summer, {
      completedClock: summer.clock,
      seed: 'slice13-warm-night',
    });
    const after = result.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(after?.coldStartRiskPct).toBe(0);
  });
});

describe('the status description matches cold-soak behaviour', () => {
  test('it no longer claims tankless implements are exempt', () => {
    const tool = findTool('get_machinery_status');
    if (tool === undefined) throw new Error('get_machinery_status is missing');
    expect(tool.description).not.toContain('exempt from cold soak');
    expect(tool.description).toContain('water-freeze cold soak');
  });
});
