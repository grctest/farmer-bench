/**
 * Fixed-seed probe for the mud-trafficability / machine-wear farmer lens (prompt 47).
 * Exercises the public tool surface through the dispatcher with seed "1".
 * Run: bun prompt_results/agent-environmental-readiness-v2/mud-trafficability-machine-wear-farmer/probes/probe-mud-trafficability.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  fieldWaterFilledPoreSpace,
  isTrafficable,
  soilTrafficabilityReason,
  TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
  TRAFFICABILITY_MAX_WFPS,
} from '../../../../src/farmbench/engine/soil.ts';
import {
  applyMachineWear,
  COLD_WEAR_MULTIPLIER,
  machineFuelBurnL,
  terrainFuelUplift,
  weatherWearMultiplier,
} from '../../../../src/farmbench/engine/machinery.ts';
import {
  assessWorkWindow,
  workWindowOperationForOrder,
} from '../../../../src/farmbench/engine/work-windows.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { runLensCounterfactual } from '../../../../src/farmbench/runner/scenario-library.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const out: Record<string, unknown> = {};

function fieldSoil(session: any, fieldId: string) {
  return session.run.state.fields.find((f: any) => f.id === fieldId)?.soil;
}

function setFieldSoil(session: any, fieldId: string, patch: Record<string, unknown>, fieldPatch: Record<string, unknown> = {}) {
  const s = session.run.state as FarmState;
  session.run = {
    ...session.run,
    state: {
      ...s,
      fields: s.fields.map((f) =>
        f.id === fieldId
          ? { ...f, ...fieldPatch, soil: { ...f.soil, ...patch } }
          : f,
      ),
    },
  };
}

function machineRow(state: FarmState, id: string) {
  const m = state.machinery.machines.find((x) => x.machineId === id);
  if (m === undefined) return null;
  return {
    condition: m.condition,
    engineHours: m.engineHours ?? null,
    fuelTankL: m.fuelTankL ?? null,
    fuelCapacityL: m.fuelCapacityL ?? null,
    mudWorkHours: m.mudWorkHours ?? null,
    weatherWearDeltaPct: m.weatherWearDeltaPct ?? null,
    outOfService: m.outOfService === true,
    liedUp: m.laidUp === true,
  };
}

function orderRow(state: FarmState, id: string) {
  const o = state.workOrders.find((x) => x.id === id);
  if (o === undefined) return null;
  return {
    status: o.status,
    pausedReason: o.pausedReason ?? null,
    lastProgressHours: o.lastProgressHours ?? null,
    machineId: o.machineId ?? null,
    operatorId: o.operatorId ?? null,
    trafficOverride: (o as unknown as { trafficOverride?: boolean }).trafficOverride ?? null,
  };
}

const fresh = await createRun({ seed: '1' });
const freshState = fresh.state as FarmState;

// ------------------------------------------------------------ 1. pure trafficability
{
  const f = freshState.fields[0]!;
  const soil = f.soil;
  const saturatedWater = soil.fieldCapacityMm;
  const underWfps = {
    ...soil,
    temperatureC: 15,
    waterMm: soil.fieldCapacityMm * 0.7,
  };
  out.pureTrafficability = {
    constants: {
      TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
      TRAFFICABILITY_MAX_WFPS,
      COLD_WEAR_MULTIPLIER,
    },
    opening: {
      fieldId: f.id,
      waterMm: soil.waterMm,
      fieldCapacityMm: soil.fieldCapacityMm,
      wiltingPointMm: soil.wiltingPointMm,
      temperatureC: soil.temperatureC,
      wfps: fieldWaterFilledPoreSpace(soil),
      reason: soilTrafficabilityReason(soil),
      trafficable: isTrafficable(soil),
    },
    frozen: {
      temperatureC: 0,
      reason: soilTrafficabilityReason({ ...soil, temperatureC: 0 }),
      trafficable: isTrafficable({ ...soil, temperatureC: 0 }),
    },
    wetButBelowThreshold: {
      ...underWfps,
      wfps: fieldWaterFilledPoreSpace(underWfps),
      reason: soilTrafficabilityReason(underWfps),
    },
    saturated: {
      waterMm: saturatedWater,
      wfps: fieldWaterFilledPoreSpace({ ...soil, waterMm: saturatedWater }),
      reason: soilTrafficabilityReason({ ...soil, waterMm: saturatedWater }),
      trafficable: isTrafficable({ ...soil, waterMm: saturatedWater }),
    },
  };
}

// ------------------------------------------------------------ 2. orientation on opening state
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const fieldStatus = await invokeTool(session, 'get_field_status', { fieldId: 'F-001' });
  const fieldData = fieldStatus.data as any;
  const fieldEntry = fieldData?.fields?.[0] ?? fieldData?.field ?? fieldData;
  const machStatus = await invokeTool(session, 'get_machinery_status', {});
  const machData = machStatus.data as any;
  const firstMachine = machData?.machines?.[0];
  const obs = await invokeTool(session, 'get_observation', {});
  const obsData = obs.data as any;
  out.orientation = {
    fieldStatusCode: fieldStatus.code,
    fieldKeys: fieldEntry === undefined ? null : Object.keys(fieldEntry),
    field: {
      trafficable: fieldEntry?.trafficable,
      trafficabilityReason: fieldEntry?.trafficabilityReason,
      soilWaterMm: fieldEntry?.soilWaterMm,
      soilTempC: fieldEntry?.soilTempC,
      waterFilledPoreSpace: fieldEntry?.waterFilledPoreSpace,
      workWindow: fieldEntry?.workWindow ?? null,
      workWearMultiplier: fieldEntry?.workWearMultiplier ?? null,
      terrainFuelUpliftPct: fieldEntry?.terrainFuelUpliftPct ?? null,
    },
    machineryStatusCode: machStatus.code,
    machineryKeys: firstMachine === undefined ? null : Object.keys(firstMachine),
    machineryFirst: firstMachine === undefined
      ? null
      : {
          machineId: firstMachine.machineId,
          condition: firstMachine.condition,
          mudWorkHours: firstMachine.mudWorkHours,
          weatherWearDeltaPct: firstMachine.weatherWearDeltaPct,
          fuelTankL: firstMachine.fuelTankL ?? null,
        },
    observationMachines: (obsData?.infrastructure?.machines ?? [])
      .slice(0, 2)
      .map((m: any) => ({ machineId: m.machineId, mudWorkHours: m.mudWorkHours, condition: m.condition })),
    observationManurePads: obsData?.infrastructure?.untrafficablePadCount ?? null,
    navCents: computeNav(freshState).total,
  };
}

// ------------------------------------------------------------ 3. work windows + trafficability
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  await invokeTool(session, 'manage_work_windows', { action: 'enable' });
  const openRead = await invokeTool(session, 'manage_work_windows', { action: 'read', fieldId: 'F-001' });
  setFieldSoil(session, 'F-001', { temperatureC: 0 }, { trafficable: false });
  const frozenRead = await invokeTool(session, 'manage_work_windows', { action: 'read', fieldId: 'F-001' });
  const sessionState = session.run.state as FarmState;
  out.workWindows = {
    openRead: (openRead.data as any)?.windows ?? null,
    frozenRead: (frozenRead.data as any)?.windows ?? null,
    assessNoTraffic: assessWorkWindow(sessionState, false),
    assessTraffic: assessWorkWindow(sessionState, true),
    operationMapping: {
      till: workWindowOperationForOrder('till'),
      plant: workWindowOperationForOrder('plant'),
      spray: workWindowOperationForOrder('spray'),
      harvest: workWindowOperationForOrder('harvest'),
      fertilize: workWindowOperationForOrder('fertilize'),
    },
  };
}

// ------------------------------------------------------------ 4. blocking at order creation (no override)
{
  // till on frozen soil: goes through workWindowGateForOrder -> code 'TRAFFICABILITY'
  {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    setFieldSoil(session, 'F-001', { temperatureC: 0 }, { trafficable: false });
    const res = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: 'F-001',
    });
    out.createTillOnFrozen = {
      ok: res.ok,
      code: res.code,
      harness: (res as any).harness ?? null,
      data: res.data,
    };
  }
  // planting on frozen soil: dedicated FIELD_NOT_TRAFFICABLE gate
  {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    setFieldSoil(session, 'F-001', { temperatureC: 0 }, { trafficable: false });
    const res = await invokeTool(session, 'plant_field', {
      fieldId: 'F-001',
      cropId: 'corn_early',
      seedUnits: 10,
    });
    out.createPlantOnFrozen = {
      ok: res.ok,
      code: res.code,
      harness: (res as any).harness ?? null,
      data: res.data,
    };
  }
  // till on saturated soil
  {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const soil = fieldSoil(session, 'F-001');
    setFieldSoil(
      session,
      'F-001',
      { waterMm: soil.fieldCapacityMm, temperatureC: 15 },
      { trafficable: false },
    );
    const res = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: 'F-001',
    });
    out.createTillOnSaturated = {
      ok: res.ok,
      code: res.code,
      harness: (res as any).harness ?? null,
      data: res.data,
    };
  }
  // forced till on frozen soil
  {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    setFieldSoil(session, 'F-001', { temperatureC: 0 }, { trafficable: false });
    const res = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId: 'F-001',
      trafficOverride: true,
    });
    out.createTillFrozenOverride = {
      ok: res.ok,
      code: res.code,
      workOrders: (session.run.state as FarmState).workOrders.length,
      trafficOverride: ((session.run.state as FarmState).workOrders.at(-1) as any)?.trafficOverride ?? null,
    };
  }
}

// ------------------------------------------------------------ 5. scheduler behaviour when a field turns bad mid-order
async function runActiveTillThen(soilPatch: Record<string, unknown>, fieldTrafficable?: boolean, operation = 'till') {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const config = await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
    operation,
  });
  const create = await invokeTool(session, 'start_work_order', {
    operation,
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  const wo = (session.run.state as FarmState).workOrders.at(-1);
  const activate = await invokeTool(session, 'activate_work_order', {
    workOrderId: wo?.id,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  if (soilPatch.temperatureC !== undefined || soilPatch.waterMm !== undefined) {
    setFieldSoil(
      session,
      'F-001',
      soilPatch,
      fieldTrafficable === undefined ? {} : { trafficable: fieldTrafficable },
    );
  }
  const before = machineRow(session.run.state as FarmState, 'row_crop_tractor_150');
  const orderBefore = orderRow(session.run.state as FarmState, wo?.id);
  for (let i = 0; i < 2; i++) {
    await invokeTool(session, 'end_phase', {});
  }
  const after = machineRow(session.run.state as FarmState, 'row_crop_tractor_150');
  return {
    configure: config.code,
    create: { ok: create.ok, code: create.code },
    activate: { ok: activate.ok, code: activate.code, data: activate.data },
    orderBefore,
    orderAfter: orderRow(session.run.state as FarmState, wo?.id),
    machineBefore: before,
    machineAfter: after,
  };
}

{
  out.scheduler = {
    warmBaseline: await runActiveTillThen({}),
    frozenMidOrder: await runActiveTillThen({ temperatureC: 0 }, false),
    frozenMidOrderCachedOnly: await runActiveTillThen({}, false),
    saturatedMidOrder: await runActiveTillThen(
      { temperatureC: 15, waterMm: 90 },
      false,
    ),
  };
}

// ------------------------------------------------------------ 6. wear and fuel (forced work and pure helpers)
{
  const tractor = freshState.machinery.machines.find(
    (m) => m.machineId === 'row_crop_tractor_150',
  )!;
  const pure = (weather: Record<string, unknown> | undefined) => {
    const worn = applyMachineWear(tractor, { hours: 4, wearFactor: 0.5, ...(weather ? { weather } : {}) });
    const ctx = weather as any;
    return {
      conditionBefore: tractor.condition,
      conditionAfter: Math.round(worn.condition * 1000) / 1000,
      loss: Math.round((tractor.condition - worn.condition) * 1000) / 1000,
      weatherWearDeltaPct: worn.weatherWearDeltaPct ?? null,
      mudWorkHours: worn.mudWorkHours ?? null,
      multiplier: weatherWearMultiplier(ctx),
      fuelUplift: terrainFuelUplift(ctx),
    };
  };
  out.wearPure = {
    warm: pure(undefined),
    frozen: pure({ temperatureC: 0 }),
    muddy: pure({ waterFraction: 0.9, temperatureC: 15 }),
    muddyForced: pure({ waterFraction: 0.9, temperatureC: 15, trafficOverride: true }),
    fuelBurn: machineFuelBurnL(4, 14, 0, 0, 0),
    fuelBurnMud: machineFuelBurnL(4, 14, 0, terrainFuelUplift({ waterFraction: 0.9 })),
  };
}

// ------------------------------------------------------------ 6b. dispatcher forced pass: real wear, fuel, mud hours
async function forcedPass(
  soilPatch: Record<string, unknown>,
  day = 1,
  trafficOverride = true,
  trafficable = false,
  machinePatch: Record<string, unknown> = {},
) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const s0 = session.run.state as FarmState;
  session.run = {
    ...session.run,
    state: {
      ...s0,
      clock: { ...s0.clock, day, ticks: 4 * (day - 1) },
      fields: s0.fields.map((f) =>
        f.id === 'F-001'
          ? {
              ...f,
              trafficable,
              soil: { ...f.soil, ...soilPatch },
            }
          : f,
      ),
      machinery: {
        ...s0.machinery,
        machines: s0.machinery.machines.map((m) =>
          m.machineId === 'row_crop_tractor_150' ? { ...m, ...machinePatch } : m,
        ),
      },
    },
  };
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
    operation: 'till',
  });
  const create = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
    ...(trafficOverride ? { trafficOverride: true } : {}),
  });
  const wo = (session.run.state as FarmState).workOrders.at(-1);
  const activate = await invokeTool(session, 'activate_work_order', {
    workOrderId: wo?.id,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  const before = machineRow(session.run.state as FarmState, 'row_crop_tractor_150');
  await invokeTool(session, 'end_phase', {});
  const after = machineRow(session.run.state as FarmState, 'row_crop_tractor_150');
  const fieldAfter = (session.run.state as FarmState).fields.find((f) => f.id === 'F-001');
  return {
    create: create.code,
    createData: create.data,
    activate: activate.code,
    activateData: activate.data,
    before,
    after,
    orderAfter: orderRow(session.run.state as FarmState, wo?.id),
    fieldAfter: {
      trafficable: fieldAfter?.trafficable,
      reason: soilTrafficabilityReason(fieldAfter!.soil),
      waterMm: fieldAfter?.soil.waterMm,
    },
    conditionLoss:
      before === null || after === null
        ? null
        : Math.round((before.condition - after.condition) * 1000) / 1000,
  };
}

{
  out.forcedPass = {
    frozenNoWinter: await forcedPass({ temperatureC: 0 }, 300),
    frozenWinterOverride: await forcedPass({ temperatureC: 0 }, 300, true, false, {
      winterDiesel: true,
      fuelTankL: 120,
    }),
    muddyTrafficable: await forcedPass({ temperatureC: 15, waterMm: 175 }, 150, false, true),
    saturatedForced: await forcedPass({ temperatureC: 15, waterMm: 200 }, 150, true, false),
    warm: await forcedPass({ temperatureC: 15, waterMm: 100 }, 150, false, true),
  };
}

// ------------------------------------------------------------ 7. consequence: pauses, resumption, cancellation window
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
    operation: 'till',
  });
  const create = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  const wo = (session.run.state as FarmState).workOrders.at(-1);
  const activate = await invokeTool(session, 'activate_work_order', {
    workOrderId: wo?.id,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  const afterActivate = orderRow(session.run.state as FarmState, wo?.id);
  // freeze mid-order and advance a phase
  setFieldSoil(session, 'F-001', { temperatureC: 0 }, { trafficable: false });
  await invokeTool(session, 'end_phase', {});
  const afterPause = orderRow(session.run.state as FarmState, wo?.id);
  // thaw and advance a phase: does the scheduler resume it?
  setFieldSoil(session, 'F-001', { temperatureC: 15, waterMm: 100 }, { trafficable: true });
  await invokeTool(session, 'end_phase', {});
  const afterThaw = orderRow(session.run.state as FarmState, wo?.id);
  // aged pause: simulate a 21-day-old pause and ask activate_work_order
  const aged = session.run.state as FarmState;
  session.run = {
    ...session.run,
    state: {
      ...aged,
      clock: {
        ...aged.clock,
        day: aged.clock.day + 21,
        ticks: aged.clock.ticks + 21 * 4,
      },
      workOrders: aged.workOrders.map((o) =>
        o.id === wo?.id
          ? { ...o, status: 'paused_weather', pausedDay: aged.clock.day, pausedYearIndex: aged.clock.yearIndex, pausedReason: 'field not trafficable' }
          : o,
      ),
    },
  };
  setFieldSoil(session, 'F-001', { temperatureC: 0 }, { trafficable: false });
  const agedActivate = await invokeTool(session, 'activate_work_order', {
    workOrderId: wo?.id,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  const afterAged = orderRow(session.run.state as FarmState, wo?.id);
  out.consequence = {
    create: create.code,
    activate: activate.code,
    afterActivate,
    afterPause,
    afterThaw,
    agedActivate: { code: agedActivate.code, data: agedActivate.data },
    afterAged,
    autoCancelPausedDays: 21,
  };
}

// ------------------------------------------------------------ 8. profit lens
{
  try {
    const result = await runLensCounterfactual('mud-trafficability-machine-wear-farmer', '1');
    out.profitLens = result;
  } catch (error) {
    out.profitLens = { error: String(error) };
  }
}

console.log(JSON.stringify(out, null, 2));
