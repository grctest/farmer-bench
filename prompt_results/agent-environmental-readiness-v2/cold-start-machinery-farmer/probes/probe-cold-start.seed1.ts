/**
 * Fixed-seed probe for the cold-start machinery farmer lens (prompt 45).
 * Exercises the public tool surface through the dispatcher with seed "1".
 * Run: bun prompt_results/agent-environmental-readiness-v2/cold-start-machinery-farmer/probes/probe-cold-start.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import {
  applyMachineWear,
  breakdownHazard,
  COLD_WEAR_MULTIPLIER,
  COLD_START_UPSET_PCT,
  coldStartFailureRisk,
  isFreezingSeason,
  machineBreakdownProbability,
} from '../../../../src/farmbench/engine/machinery.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { evaluateColdStartDrivers } from '../../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const out: Record<string, unknown> = {};

function machineRow(state: FarmState, id: string) {
  const machine = state.machinery.machines.find((m) => m.machineId === id);
  if (machine === undefined) return null;
  return {
    condition: machine.condition,
    engineHours: machine.engineHours,
    fuelTankL: machine.fuelTankL ?? null,
    fuelCapacityL: machine.fuelCapacityL ?? null,
    winterDiesel: machine.winterDiesel === true,
    coldStartRiskPct: machine.coldStartRiskPct ?? null,
    appliedWearMultiplier:
      (machine as unknown as { appliedWearMultiplier?: number })
        .appliedWearMultiplier ?? null,
    laidUp: machine.laidUp === true,
    outOfService: machine.outOfService === true,
  };
}

// ---------------------------------------------------------------- 1. pure engine anchors
out.pure = {
  COLD_START_UPSET_PCT,
  COLD_WEAR_MULTIPLIER,
  isFreezingSeason: {
    'calendar day 1 (no reading)': isFreezingSeason(1),
    'calendar day 300 (no reading)': isFreezingSeason(300),
    'day 300 + 0C': isFreezingSeason(300, 0),
    'day 300 + 5C': isFreezingSeason(300, 5),
    'day 200 + -1C': isFreezingSeason(200, -1),
  },
  coldStartFailureRisk: {
    'summer, freezing': coldStartFailureRisk(false, true),
    'winter, freezing': coldStartFailureRisk(true, true),
    'summer, warm': coldStartFailureRisk(false, false),
  },
  breakdownHazard_cond80_5h: breakdownHazard({ condition: 80 } as never, 5),
  machineBreakdownProbability_base_plus_cold:
    machineBreakdownProbability(0.02, {
      inRegime: true,
      neglectUplift: 0,
      coldRisk: 0.25,
    }),
};

const fresh = await createRun({ seed: '1' });
const baseMachine = fresh.state.machinery.machines.find(
  (m) => m.machineId === 'row_crop_tractor_150',
)!;
function wearProbe(weather: Record<string, unknown> | undefined, factor: number) {
  const worn = applyMachineWear(baseMachine, {
    hours: 4,
    wearFactor: factor,
    ...(weather === undefined ? {} : { weather }),
  });
  return {
    conditionBefore: baseMachine.condition,
    conditionAfter: Math.round(worn.condition * 1000) / 1000,
    loss: Math.round((baseMachine.condition - worn.condition) * 1000) / 1000,
    weatherWearDeltaPct: worn.weatherWearDeltaPct ?? null,
  };
}
out.wear = {
  'warm, factor 0.5': wearProbe(undefined, 0.5),
  'cold air (temp -1), factor 4': wearProbe({ temperatureC: -1 }, 4),
  'cold air + trafficOverride, factor 4': wearProbe(
    { temperatureC: -1, trafficOverride: true },
    4,
  ),
  'cold air (temp -1), factor 0.5 (if multiplier were flat)': wearProbe(
    { temperatureC: -1 },
    0.5,
  ),
};

// ---------------------------------------------------------------- 2. seed-1 freeze calendar
let freezeDays = 0;
let firstFreezeDay: number | null = null;
for (let day = 1; day <= 365; day++) {
  const w = weatherForRunDay({
    seed: '1',
    climate: fresh.state.climate,
    yearIndex: 0,
    day,
  });
  const mean = (w.tMinC + w.tMaxC) / 2;
  if (isFreezingSeason(day, mean)) {
    freezeDays += 1;
    if (firstFreezeDay === null) firstFreezeDay = day;
  }
}
let bandDays = 0;
for (let day = 1; day <= 365; day++) if (isFreezingSeason(day)) bandDays += 1;
out.calendar = {
  temperatureDrivenFreezeDays: freezeDays,
  firstTemperatureFreezeDay: firstFreezeDay,
  calendarBandDays: bandDays,
  calendarBand: 'day<=45 or day>=330',
};

// ---------------------------------------------------------------- 3. orientation (day 1)
{
  const session = createSession(fresh);
  const status = await invokeTool(session, 'get_machinery_status', {});
  const d = status.data as any;
  out.orientationDay1 = {
    code: status.code,
    freezing: d.machines[0]?.freezing,
    freezingBasis: d.machines[0]?.freezingBasis,
    coldStartRiskPct: d.machines[0]?.coldStartRiskPct,
    winterDiesel: d.machines[0]?.winterDiesel,
    fuelTankL: d.machines[0]?.fuelTankL,
    condition: d.machines[0]?.condition,
    coldExposureApplicable: d.machines[0]?.coldExposureApplicable,
  };
}

// ---------------------------------------------------------------- 4. winter day 300 status + cold exposure
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const s0 = session.run.state;
  const machines = s0.machinery.machines.map((m) =>
    m.machineId === 'row_crop_tractor_150' ? { ...m, fuelTankL: 60 } : m,
  );
  session.run = {
    ...session.run,
    state: {
      ...s0,
      machinery: { machines },
      clock: { ...s0.clock, day: 300, ticks: 1196 },
    },
  };
  const before = machineRow(session.run.state, 'row_crop_tractor_150');
  const status = await invokeTool(session, 'get_machinery_status', {});
  const d = status.data as any;
  out.winterStatusDay300 = {
    code: status.code,
    freezing: d.machines[0]?.freezing,
    freezingBasis: d.machines[0]?.freezingBasis,
    coldStartRiskPct_rowTractor: d.machines.find(
      (m: any) => m.machineId === 'row_crop_tractor_150',
    )?.coldStartRiskPct,
    fuel: d.machines.find((m: any) => m.machineId === 'row_crop_tractor_150')
      ?.fuelTankL,
  };
  const obs = await invokeTool(session, 'get_observation', {});
  const infra = (obs.data as any).infrastructure?.machines ?? [];
  out.observationBeforeNight = {
    coldStartRiskPct: infra.find(
      (m: any) => m.machineId === 'row_crop_tractor_150',
    )?.coldStartRiskPct,
    coldAlerts: ((obs.data as any).alerts ?? []).filter((a: any) =>
      /cold|freez/i.test(a.message ?? ''),
    ).length,
  };
  // advance to Night: morning -> afternoon -> evening -> night
  for (let i = 0; i < 3; i++) await invokeTool(session, 'end_phase', {});
  const after = machineRow(session.run.state, 'row_crop_tractor_150');
  const obs2 = await invokeTool(session, 'get_observation', {});
  out.coldExposureNight = {
    clock: session.run.state.clock,
    before,
    after,
    conditionLoss:
      before === null || after === null
        ? null
        : Math.round((before.condition - after.condition) * 100) / 100,
    coldAlertsAfter: ((obs2.data as any).alerts ?? [])
      .filter((a: any) => /cold|freez/i.test(a.message ?? ''))
      .map((a: any) => a.id),
  };
}

// ---------------------------------------------------------------- 5. frozen-ground work order (no override)
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const s0 = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...s0,
      fields: s0.fields.map((f, i) =>
        i === 0 ? { ...f, soil: { ...f.soil, temperatureC: -1 } } : f,
      ),
      clock: { ...s0.clock, day: 300, ticks: 1196 },
    },
  };
  const r = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
  });
  out.frozenGroundCreate = {
    code: r.code,
    ok: r.ok,
    harness: (r as any).harness ?? null,
    data: r.data,
  };
}

// ---------------------------------------------------------------- 6. cold-start gate, tank grade trap, pump top-up
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const s0 = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...s0,
      fields: s0.fields.map((f, i) =>
        i === 0 ? { ...f, soil: { ...f.soil, temperatureC: -1 } } : f,
      ),
      clock: { ...s0.clock, day: 300, ticks: 1196 },
    },
  };
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
    operation: 'till',
  });
  const created = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
    trafficOverride: true,
  });
  const wo = (session.run.state.workOrders ?? []).at(-1) as any;
  const activateSummer = await invokeTool(session, 'activate_work_order', {
    workOrderId: wo.id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
  });
  const refuelFull = await invokeTool(session, 'refuel', {
    machineId: 'row_crop_tractor_150',
    litres: 20,
    source: 'pump',
    grade: 'winter',
  });
  // pump top-up loophole: partial summer tank + small winter top-up
  const s1 = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...s1,
      machinery: {
        machines: s1.machinery.machines.map((m) =>
          m.machineId === 'row_crop_tractor_150'
            ? { ...m, fuelTankL: 200, winterDiesel: false }
            : m,
        ),
      },
    },
  };
  const refuelLoophole = await invokeTool(session, 'refuel', {
    machineId: 'row_crop_tractor_150',
    litres: 20,
    source: 'pump',
    grade: 'winter',
  });
  out.mitigation = {
    createOrder: created.code,
    activateSummerDiesel: {
      code: activateSummer.code,
      data: activateSummer.data,
    },
    refuelFullTank: { code: refuelFull.code, data: refuelFull.data },
    pumpTopUpIntoSummerTank: {
      code: refuelLoophole.code,
      winterDiesel: (refuelLoophole.data as any)?.winterDiesel,
      grade: (refuelLoophole.data as any)?.grade,
      fuelTankL: (refuelLoophole.data as any)?.fuelTankL,
    },
    machineAfterTopUp: machineRow(
      session.run.state,
      'row_crop_tractor_150',
    ),
  };
}

// ---------------------------------------------------------------- 7. cold wear with winter fuel
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const s0 = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...s0,
      fields: s0.fields.map((f, i) =>
        i === 0 ? { ...f, soil: { ...f.soil, temperatureC: -1 } } : f,
      ),
      machinery: {
        machines: s0.machinery.machines.map((m) =>
          m.machineId === 'row_crop_tractor_150'
            ? { ...m, fuelTankL: 100, winterDiesel: false }
            : m,
        ),
      },
      clock: { ...s0.clock, day: 300, ticks: 1196 },
    },
  };
  const refuel = await invokeTool(session, 'refuel', {
    machineId: 'row_crop_tractor_150',
    litres: 30,
    source: 'pump',
    grade: 'winter',
  });
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
    operation: 'till',
  });
  await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
    trafficOverride: true,
  });
  const wo = (session.run.state.workOrders ?? []).at(-1) as any;
  const activate = await invokeTool(session, 'activate_work_order', {
    workOrderId: wo.id,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
  });
  const before = machineRow(session.run.state, 'row_crop_tractor_150');
  const phases: unknown[] = [];
  for (let i = 0; i < 2; i++) {
    await invokeTool(session, 'end_phase', {});
    const row = machineRow(session.run.state, 'row_crop_tractor_150');
    const order = session.run.state.workOrders.find((o) => o.id === wo.id);
    phases.push({
      clock: session.run.state.clock,
      ...row,
      orderStatus: order?.status,
      lastProgressHours: order?.lastProgressHours,
    });
  }
  out.coldWear = {
    refuel: { code: refuel.code, winterDiesel: (refuel.data as any)?.winterDiesel },
    activate: activate.code,
    before,
    phases,
  };
}

// ---------------------------------------------------------------- 8. profit lens is a static proxy
{
  const drivers = evaluateColdStartDrivers(fresh.state, ['1']);
  const row = drivers[0] as any;
  out.profitLens = {
    id: row.id,
    horizonDays: row.horizonDays,
    careful: row.careful,
    control: row.control,
    deltaNAVCents: row.deltaNAVCents,
    deltaConditionPct: row.deltaConditionPct,
    deltaDowntimeDays: row.deltaDowntimeDays,
    pass: row.pass,
    openingNavCents: computeNav(fresh.state).total,
  };
}

console.log(JSON.stringify(out, null, 2));
