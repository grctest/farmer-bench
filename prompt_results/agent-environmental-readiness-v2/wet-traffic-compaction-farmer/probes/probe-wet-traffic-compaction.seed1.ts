/**
 * Fixed-seed probe for the wet-traffic-compaction farmer lens (prompt 61).
 * Exercises the public tool surface through the dispatcher with seed "1".
 * Run: bun prompt_results/agent-environmental-readiness-v2/wet-traffic-compaction-farmer/probes/probe-wet-traffic-compaction.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyFieldOperationCompletion,
  compactionAfterPass,
  machinePhysicsForOrder,
} from '../../../../src/farmbench/engine/crop-operations.ts';
import {
  terrainFuelUplift,
  weatherWearMultiplier,
} from '../../../../src/farmbench/engine/machinery.ts';
import {
  compactionUplift,
  compactionYieldFactor,
  DEEP_COMPACTION_ANNUAL_PERSISTENCE,
  deepCompactionCarryover,
  soilGradingQualityFactor,
} from '../../../../src/farmbench/engine/soil-grading.ts';
import {
  fieldCapacityMmForTexture,
  fieldWaterFilledPoreSpace,
  isTrafficable,
  SOIL_NITROGEN_BASELINES,
  soilTrafficabilityReason,
  TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
  TRAFFICABILITY_MAX_WFPS,
  wiltingPointMmForTexture,
} from '../../../../src/farmbench/engine/soil.ts';
import {
  assessWorkWindow,
  workWindowOperationForOrder,
} from '../../../../src/farmbench/engine/work-windows.ts';
import {
  TILLAGE_COMPACTION_RELIEF_PER_TICK,
  tillagePolicySettlement,
} from '../../../../src/farmbench/engine/tillage-policy.ts';
import { waterCellTick } from '../../../../src/farmbench/engine/spatial/kernels.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';

const out: Record<string, unknown> = {};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function patchState(
  session: any,
  mutate: (state: FarmState) => FarmState,
): void {
  session.run = { ...session.run, state: mutate(session.run.state as FarmState) };
}

function patchField(
  session: any,
  fieldId: string,
  fieldPatch: Record<string, unknown> = {},
  soilPatch: Record<string, unknown> = {},
): void {
  patchState(session, (state) => ({
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId
        ? ({ ...field, ...fieldPatch, soil: { ...field.soil, ...soilPatch } } as any)
        : field,
    ),
  }));
}

function fieldOf(session: any, fieldId = 'F-001') {
  return (session.run.state as FarmState).fields.find(
    (field) => field.id === fieldId,
  );
}

/** Compact summary of one get_field_status row. */
function statusRow(status: any) {
  const data = status?.data;
  const row = data?.fields?.[0] ?? data;
  if (row === undefined) return null;
  return {
    code: status.code,
    trafficable: row.trafficable,
    trafficabilityReason: row.trafficabilityReason,
    waterFilledPoreSpace: row.waterFilledPoreSpace,
    soilWaterMm: row.soilWaterMm,
    soilTempC: row.soilTempC,
    compaction: row.compaction,
    compactionProjection: row.compactionProjection ?? null,
    deepCompaction: row.deepCompaction ?? null,
    rootingDepthCm: row.rootingDepthCm ?? null,
    tillageSystem: row.tillageSystem ?? null,
    zoneCount: row.zoneCount ?? null,
  };
}

function observationField(session: any, fieldId = 'F-001') {
  return null as any;
}

/** Advance one phase, closing the reflection window when it opens. */
async function stepPhase(session: any) {
  let result = await invokeTool(session, 'end_phase', {});
  if (
    result.code === 'PHASE_NOT_ALLOWED' &&
    (result.data as any)?.phase === 'reflection'
  ) {
    await invokeTool(session, 'end_day', {});
    result = await invokeTool(session, 'end_phase', {});
  }
  return result;
}

/** Raise every opening machine's condition so a probe pass is not cut by breakdown. */
function raiseMachines(session: any, condition = 95) {
  patchState(session, (state) => ({
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) => {
        const { readyTick: _ready, ...rest } = machine as any;
        void _ready;
        return { ...rest, condition, outOfService: false };
      }),
    },
  }));
}

/** Clear an accidental breakdown so a probe pass can finish (probe-only recovery). */
function clearBreakdown(session: any) {
  patchState(session, (state) => ({
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) => {
        const { readyTick: _ready, ...rest } = machine as any;
        void _ready;
        return { ...rest, condition: 100, outOfService: false };
      }),
    },
  }));
}

/** Run one order to completion through the dispatcher, recovering probe-only faults. */
async function runOrderToCompletion(
  session: any,
  orderId: string,
  machineId: string,
  operator: string,
  maxPhases = 16,
) {
  let phases = 0;
  for (; phases < maxPhases; phases++) {
    const current = (session.run.state as FarmState).workOrders.find(
      (candidate) => candidate.id === orderId,
    );
    if (current === undefined || current.status === 'complete') break;
    if (current.status === 'paused_operator' || current.status === 'paused_weather') {
      clearBreakdown(session);
      await invokeTool(session, 'activate_work_order', {
        workOrderId: orderId,
        machineId,
        operator,
      });
    }
    await stepPhase(session);
  }
  return (session.run.state as FarmState).workOrders.find(
    (candidate) => candidate.id === orderId,
  );
}

// ============================================================================
// 1. Pure physics: one bounded compaction model.
// ============================================================================
{
  const run = await createRun({ seed: '1' });
  const soil = run.state.fields[0]!.soil;
  const loamAt = (waterMm: number) => ({
    ...soil,
    temperatureC: 15,
    waterMm,
  });
  out.purePhysics = {
    thresholds: {
      TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION,
      TRAFFICABILITY_MAX_WFPS,
    },
    // Persisted soil water is bounded by assertSoilState: wilting <= water <= fieldCapacity.
    // The resulting maximum WFPS per texture is far below the 0.85 wet-uplift floor.
    maxWfpsByTexture: Object.fromEntries(
      (Object.keys(SOIL_NITROGEN_BASELINES) as (keyof typeof SOIL_NITROGEN_BASELINES)[]).map(
        (texture) => {
          const fc = fieldCapacityMmForTexture(texture);
          const saturation = SOIL_NITROGEN_BASELINES[texture].saturation;
          return [
            texture,
            {
              fieldCapacityMm: fc,
              wiltingPointMm: wiltingPointMmForTexture(texture),
              saturation,
              maxWfpsAtFieldCapacity: Math.round((fc / (saturation * 1000)) * 1000) / 1000,
              wetUpliftReachable: fc / (saturation * 1000) > 0.85,
            },
          ];
        },
      ),
    ),
    trafficabilityLoam: {
      // loam: wp 80, fc 200, saturation 0.40
      atFieldCapacity200: {
        wfps: fieldWaterFilledPoreSpace(loamAt(200)),
        reason: soilTrafficabilityReason(loamAt(200)),
        trafficable: isTrafficable(loamAt(200)),
      },
      atPaw85_182: {
        wfps: fieldWaterFilledPoreSpace(loamAt(182)),
        reason: soilTrafficabilityReason(loamAt(182)),
        trafficable: isTrafficable(loamAt(182)),
      },
      atWfps75_300: {
        wfps: fieldWaterFilledPoreSpace(loamAt(300)),
        reason: soilTrafficabilityReason(loamAt(300)),
        trafficable: isTrafficable(loamAt(300)),
      },
      atWetUpliftFloor341: {
        wfps: fieldWaterFilledPoreSpace(loamAt(341)),
        reason: soilTrafficabilityReason(loamAt(341)),
        trafficable: isTrafficable(loamAt(341)),
      },
    },
    uplift: {
      dryLight: compactionUplift({ implementWeightKg: 2500, saturation: 0.5 }),
      dryHeavy: compactionUplift({ implementWeightKg: 8000, saturation: 0.5 }),
      wetLight: compactionUplift({ implementWeightKg: 2500, saturation: 0.9 }),
      wetHeavy: compactionUplift({ implementWeightKg: 8000, saturation: 0.9 }),
      wetHeavyPressure: compactionUplift({
        implementWeightKg: 8000,
        tyrePressureKpa: 180,
        saturation: 0.9,
      }),
      wetHeavyPressureLane: compactionUplift({
        implementWeightKg: 8000,
        tyrePressureKpa: 180,
        trafficLaneId: 'tramline',
        saturation: 0.9,
      }),
      wetMax: compactionUplift({
        implementWeightKg: 50_000,
        tyrePressureKpa: 400,
        saturation: 0.9,
      }),
      dryAtFieldCapacityWfps: compactionUplift({
        implementWeightKg: 8000,
        tyrePressureKpa: 180,
        saturation: 0.4,
        waterFilledPoreSpace: 0.5,
      }),
    },
    afterPass: {
      loamFieldCapacity: compactionAfterPass({
        soil: { waterMm: 200, saturation: 0.4 },
        compaction: 0,
        physics: { implementWeightKg: 6000 },
      }),
      loamWet090: compactionAfterPass({
        soil: { waterMm: 200, saturation: 0.4 },
        compaction: 0,
        physics: { implementWeightKg: 6000 },
      }),
    },
    yieldFactor: [0, 0.25, 0.417, 0.5, 0.75, 1].map((compaction) => ({
      compaction,
      factor: compactionYieldFactor(compaction),
    })),
    gradingFactor: {
      clean: soilGradingQualityFactor({
        soilClass: 'B',
        compaction: 0,
        stoneLoad: 0,
        cropId: 'corn',
      }),
      compacted05: soilGradingQualityFactor({
        soilClass: 'B',
        compaction: 0.5,
        stoneLoad: 0,
        cropId: 'corn',
        waterFilledPoreSpace: 0.5,
        saturation: 0.4,
      }),
      compacted09Wet: soilGradingQualityFactor({
        soilClass: 'B',
        compaction: 0.9,
        stoneLoad: 0,
        cropId: 'corn',
        waterFilledPoreSpace: 0.9,
        saturation: 0.4,
      }),
      deep06Root60: soilGradingQualityFactor({
        soilClass: 'B',
        compaction: 0,
        stoneLoad: 0,
        deepCompaction: 0.6,
        rootingDepthCm: 60,
        cropId: 'corn',
      }),
      deep06Root120: soilGradingQualityFactor({
        soilClass: 'B',
        compaction: 0,
        stoneLoad: 0,
        deepCompaction: 0.6,
        rootingDepthCm: 120,
        cropId: 'corn',
      }),
    },
    deepCarry: deepCompactionCarryover({
      deepCompaction: 0.6,
      fromYearIndex: 0,
      fromDay: 365,
      toYearIndex: 1,
      toDay: 1,
    }),
    deepPersistence: DEEP_COMPACTION_ANNUAL_PERSISTENCE,
    doubleMode: {
      compactionFromUpliftOnly: compactionUplift({
        implementWeightKg: 6000,
        waterFilledPoreSpace: 0.9,
        saturation: 0.4,
      }),
    },
    forcedPassCost: {
      wearAtFieldCapacity: weatherWearMultiplier({
        waterFraction: 1,
        temperatureC: 15,
        trafficOverride: true,
      }),
      wearDry: weatherWearMultiplier({
        waterFraction: 0.35,
        temperatureC: 15,
        trafficOverride: false,
      }),
      fuelUpliftFieldCapacity: terrainFuelUplift({
        waterFraction: 1,
        temperatureC: 15,
        trafficOverride: true,
      }),
      fuelUpliftDry: terrainFuelUplift({
        waterFraction: 0.35,
        temperatureC: 15,
      }),
    },
  };
}

// ============================================================================
// 2. Orientation: does get_field_status expose compaction / moisture / traffic?
// ============================================================================
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const status = await invokeTool(session, 'get_field_status', { fieldId: 'F-001' });
  const fields = (status.data as any)?.fields ?? [];
  const rowKeys = fields[0] === undefined ? [] : Object.keys(fields[0]).sort();
  const obsOpen = await invokeTool(session, 'get_observation', {});
  const obsField = (obsOpen.data as any)?.fields?.[0];
  const soilReport = await invokeTool(session, 'get_soil_report', { fieldId: 'F-001' });
  const soilStatus = await invokeTool(session, 'get_soil_status', { fieldId: 'F-001' });

  // Now set persisted compaction / deep compaction and re-read.
  patchField(
    session,
    'F-001',
    { compaction: 0.42, deepCompaction: 0.5, rootingDepthCm: 90 },
    {},
  );
  const statusAfter = await invokeTool(session, 'get_field_status', { fieldId: 'F-001' });
  const obsAfter = await invokeTool(session, 'get_observation', {});
  const obsFieldAfter = (obsAfter.data as any)?.fields?.[0];
  const soilReportAfter = await invokeTool(session, 'get_soil_report', { fieldId: 'F-001' });

  out.orientation = {
    opening: {
      status: statusRow(status),
      statusHasCompactionProjection: rowKeys.includes('compactionProjection'),
      statusHasDeepCompaction: rowKeys.includes('deepCompaction'),
      statusHasRootingDepth: rowKeys.includes('rootingDepthCm'),
      obsFieldCompactionKeys:
        obsField === undefined
          ? null
          : Object.keys(obsField)
              .filter((key) => /compact|traffic|water/i.test(key))
              .sort(),
      soilReportCode: soilReport.code,
      soilReportHasCompaction:
        soilReport.code === 'OK'
          ? JSON.stringify(soilReport.data).includes('compaction')
          : false,
      soilStatusCode: soilStatus.code,
      soilStatusHasCompaction:
        soilStatus.code === 'OK'
          ? JSON.stringify(soilStatus.data).includes('compaction')
          : false,
    },
    afterCompactionSet: {
      status: statusRow(statusAfter),
      obsCompaction: obsFieldAfter?.compaction ?? null,
      obsCompactionProjection: obsFieldAfter?.compactionProjection ?? null,
      obsDeepCompaction: obsFieldAfter?.deepCompaction ?? null,
      obsRootingDepthCm: obsFieldAfter?.rootingDepthCm ?? null,
      soilReportAfterCode: soilReportAfter.code,
      soilReportAfterHasCompaction:
        soilReportAfter.code === 'OK'
          ? JSON.stringify(soilReportAfter.data).includes('compaction')
          : false,
    },
  };
}

// ============================================================================
// 3. Wet-window decision: trafficability + work windows gate a heavy pass.
// ============================================================================
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const state0 = session.run.state as FarmState;
  const workWindowAtOpening = (state0 as any).extendedSystems?.workWindow ?? null;

  // Enable work windows through the public tool, then read for a trafficable field.
  const enable = await invokeTool(session, 'manage_work_windows', { action: 'enable' });
  const readOpen = await invokeTool(session, 'manage_work_windows', {
    action: 'read',
    fieldId: 'F-001',
  });
  // Saturated (field-capacity) field: mark not trafficable as agronomy would.
  patchField(session, 'F-001', { trafficable: false }, { waterMm: 200, temperatureC: 15 });
  const readWet = await invokeTool(session, 'manage_work_windows', {
    action: 'read',
    fieldId: 'F-001',
  });
  // Frozen field.
  patchField(session, 'F-001', { trafficable: false }, { temperatureC: 0 });
  const readFrozen = await invokeTool(session, 'manage_work_windows', {
    action: 'read',
    fieldId: 'F-001',
  });

  // start_work_order till on saturated field, no override.
  const tillWetBlocked = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  // ...with trafficOverride true.
  const tillWetForced = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    trafficOverride: true,
  });
  const forcedOrder =
    (session.run.state as FarmState).workOrders.at(-1) as any;

  // Field-capacity field (not frozen) without override.
  patchField(session, 'F-001', { trafficable: false }, { temperatureC: 15, waterMm: 200 });
  const tillFieldCapacityBlocked = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });

  // plant_field on an untrafficable field.
  const plantBlocked = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'corn',
    seedUnits: 1_340_000,
  });
  patchField(session, 'F-001', { trafficable: false }, { temperatureC: 15, waterMm: 200 });
  const sprayBlocked = await invokeTool(session, 'spray_field', { fieldId: 'F-001' });
  const harvestBlocked = await invokeTool(session, 'harvest_field', { fieldId: 'F-001' });

  out.wetWindow = {
    workWindowAtOpening,
    enableCode: enable.code,
    readOpen: (readOpen.data as any)?.windows ?? null,
    readWet: (readWet.data as any)?.windows ?? null,
    readFrozen: (readFrozen.data as any)?.windows ?? null,
    tillWetBlocked: { code: tillWetBlocked.code, data: tillWetBlocked.data },
    tillWetForced: {
      code: tillWetForced.code,
      trafficOverride: forcedOrder?.trafficOverride ?? null,
      effectData: forcedOrder?.effectData ?? forcedOrder?.effectData,
    },
    tillFieldCapacityBlocked: {
      code: tillFieldCapacityBlocked.code,
      data: tillFieldCapacityBlocked.data,
    },
    plantBlocked: { code: plantBlocked.code, data: plantBlocked.data },
    sprayBlocked: { code: sprayBlocked.code, data: sprayBlocked.data },
    harvestBlocked: { code: harvestBlocked.code, data: harvestBlocked.data },
    operationMapping: {
      till: workWindowOperationForOrder('till'),
      plant: workWindowOperationForOrder('plant'),
      spray: workWindowOperationForOrder('spray'),
      harvest: workWindowOperationForOrder('harvest'),
      fertilize: workWindowOperationForOrder('fertilize'),
    },
  };
}

// ============================================================================
// 4. Mid-order wetting: does the scheduler pause an active pass?
// ============================================================================
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  raiseMachines(session, 100);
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
  const order = (session.run.state as FarmState).workOrders.at(-1)!;
  const activate = await invokeTool(session, 'activate_work_order', {
    workOrderId: order.id,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  // Field turns non-trafficable immediately after activation, before progress.
  patchField(
    session,
    'F-001',
    { trafficable: false },
    { waterMm: 200, temperatureC: 15 },
  );
  await stepPhase(session);
  const after = (session.run.state as FarmState).workOrders.find(
    (candidate) => candidate.id === order.id,
  );
  out.midOrderWet = {
    createCode: create.code,
    activateCode: activate.code,
    statusAfterWet: after?.status ?? null,
    pausedReason: after?.pausedReason ?? null,
    pausedDay: after?.pausedDay ?? null,
    progressPct: after?.progressPct ?? null,
  };
}

// ============================================================================
// 5. Compaction debit: till on a wet field (forced), light vs heavy weight.
// ============================================================================
async function wetTill(input: {
  heavy: boolean;
  waterMm: number;
  temperatureC: number;
}) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  raiseMachines(session);
  patchField(
    session,
    'F-001',
    { trafficable: false },
    { waterMm: input.waterMm, temperatureC: input.temperatureC },
  );
  const configure = await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
    operation: 'till',
    ...(input.heavy ? { implementWeightKg: 8000, tyrePressureKpa: 180 } : {}),
  });
  const create = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
    trafficOverride: true,
  });
  const order = (session.run.state as FarmState).workOrders.at(-1)!;
  const activate = await invokeTool(session, 'activate_work_order', {
    workOrderId: order.id,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  const physics = machinePhysicsForOrder(session.run.state as FarmState, order);
  const done = await runOrderToCompletion(
    session,
    order.id,
    'row_crop_tractor_150',
    'W-owner',
  );
  const status = done?.status ?? order.status;
  const phases = 0;
  const fieldAfter = fieldOf(session) as any;
  return {
    configureCode: configure.code,
    createCode: create.code,
    activateCode: activate.code,
    physics,
    phases,
    status,
    compactionAfter: fieldAfter?.compaction ?? null,
    deepCompactionAfter: fieldAfter?.deepCompaction ?? null,
    rootingDepthAfter: fieldAfter?.rootingDepthCm ?? null,
    seedbedPrepared: fieldAfter?.seedbedPrepared ?? null,
    soilWaterAfter: fieldAfter?.soil?.waterMm ?? null,
  };
}

{
  // Engine control: apply the same till completion while the machine binding is
  // still present (before completeWorkOrder releases it), so we can see the
  // intended uplift the scheduler path never receives.
  const directRun = await createRun({ seed: '1' });
  const directSession = createSession(directRun);
  raiseMachines(directSession, 100);
  patchField(
    directSession,
    'F-001',
    { trafficable: false },
    { waterMm: 200, temperatureC: 15 },
  );
  await invokeTool(directSession, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
    operation: 'till',
    implementWeightKg: 8000,
    tyrePressureKpa: 180,
  });
  await invokeTool(directSession, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
    trafficOverride: true,
  });
  const directOrder = (directSession.run.state as FarmState).workOrders.at(-1)!;
  await invokeTool(directSession, 'activate_work_order', {
    workOrderId: directOrder.id,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  });
  const liveOrder = (directSession.run.state as FarmState).workOrders.find(
    (candidate) => candidate.id === directOrder.id,
  )!;
  const directDone = applyFieldOperationCompletion(
    directSession.run.state as FarmState,
    liveOrder,
    (directSession.run.state as FarmState).clock,
  );
  out.compactionDebit = {
    wetHeavy: await wetTill({ heavy: true, waterMm: 200, temperatureC: 15 }),
    wetLight: await wetTill({ heavy: false, waterMm: 200, temperatureC: 15 }),
    fieldCapacityHeavy: await wetTill({
      heavy: true,
      waterMm: 200,
      temperatureC: 15,
    }),
    directBoundOrderControl: {
      orderMachineId: liveOrder.machineId,
      orderConfiguredAttachmentId:
        (liveOrder as any).configuredAttachmentId ?? null,
      compactionAfter: (directDone.fields[0] as any)?.compaction ?? null,
      deepCompactionAfter: (directDone.fields[0] as any)?.deepCompaction ?? null,
      rootingDepthAfter: (directDone.fields[0] as any)?.rootingDepthCm ?? null,
    },
  };
}

// ============================================================================
// 6. Planting on the default (zoned) field: does a wet planting debited?
// ============================================================================
async function wetPlant(input: { zoned: boolean; heavy: boolean }) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  patchState(session, (state) => ({
    ...state,
    clock: { ...state.clock, day: 50, ticks: 4 * 49, phase: 'morning' },
    inventory: [
      ...state.inventory,
      {
        id: 'L-SEED-TEST',
        productId: 'seed-corn',
        quantity: 1_500_000,
        unit: 'seeds',
        valueCents: 500_000,
      } as any,
    ],
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === 'planter_8row' || machine.machineId === 'row_crop_tractor_150'
          ? { ...machine, condition: 95 }
          : machine,
      ),
    },
  }));
  if (!input.zoned) {
    patchState(session, (state) => ({
      ...state,
      fields: state.fields.map((field) =>
        field.id === 'F-001'
          ? (() => {
              const { zones: _zones, gridRef: _grid, ...rest } = field as any;
              return rest as any;
            })()
          : field,
      ),
    }));
  }
  patchField(
    session,
    'F-001',
    { trafficable: false },
    { waterMm: 200, temperatureC: 16 },
  );
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operation: 'plant',
    ...(input.heavy ? { implementWeightKg: 8000, tyrePressureKpa: 180 } : {}),
  });
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'corn',
    seedUnits: 1_340_000,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
    trafficOverride: true,
  });
  const order = (session.run.state as FarmState).workOrders.at(-1)!;
  if (order !== undefined && order.status !== 'proposed') {
    await invokeTool(session, 'activate_work_order', {
      workOrderId: order.id,
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
  }
  let phases = 0;
  for (; phases < 8; phases++) {
    const current = (session.run.state as FarmState).workOrders.find(
      (candidate) => candidate.id === order?.id,
    );
    if (current?.status === 'complete') break;
    if (current?.status === 'paused_operator') {
      await invokeTool(session, 'resume_work_order', { workOrderId: order.id });
    }
    await stepPhase(session);
  }
  const fieldAfter = fieldOf(session) as any;
  return {
    plantCode: plant.code,
    plantData: plant.code === 'OK' ? undefined : plant.data,
    orderId: order?.id ?? null,
    phases,
    orderStatus:
      (session.run.state as FarmState).workOrders.find(
        (candidate) => candidate.id === order?.id,
      )?.status ?? null,
    compactionAfter: fieldAfter?.compaction ?? null,
    zones: fieldAfter?.zones?.map((zone: any) => ({
      id: zone.id,
      cropId: zone.cropStand?.cropId ?? null,
    })) ?? null,
    fieldCropStand: fieldAfter?.cropStand?.cropId ?? null,
  };
}

{
  out.plantingCompaction = {
    zonedDefault: await wetPlant({ zoned: true, heavy: true }),
    unzonedControl: await wetPlant({ zoned: false, heavy: true }),
  };
}

// ============================================================================
// 7. Relief: per-tick policy, deep-rip work order, rooting, carryover.
// ============================================================================
{
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const fieldBase = fieldOf(session) as any;
  // tillage policy settlement on a field with compaction
  const fieldWithCompaction = { ...fieldBase, compaction: 0.5 };
  const policyPlain = tillagePolicySettlement(fieldWithCompaction);
  const policyNoTill = tillagePolicySettlement({
    ...fieldWithCompaction,
    tillageSystem: 'no_till',
  });
  const policyConventional = tillagePolicySettlement({
    ...fieldWithCompaction,
    tillageSystem: 'conventional',
  });

  // Deep-rip work order via the public dispatcher: declare depth + spacing.
  patchState(session, (state) => ({
    ...state,
    clock: { ...state.clock, day: 50, ticks: 4 * 49, phase: 'morning' },
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((machine) => ({
        ...machine,
        condition: 95,
      })),
    },
  }));
  patchField(
    session,
    'F-001',
    { compaction: 0.5, deepCompaction: 0.6, rootingDepthCm: 60, trafficable: true },
    { temperatureC: 16, waterMm: 140 },
  );
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
    operation: 'till',
  });
  const deepArguments = {
    operation: 'till',
    fieldId: 'F-001',
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
    deepDepthCm: 45,
    shankSpacingCm: 30,
  };
  const deepCreate = await invokeTool(session, 'start_work_order', deepArguments);
  // Engine-path control: call the same handler directly (bypassing the closed
  // provider schema) so we can see whether the deep_till branch works at all.
  const catalog = await loadCatalogBundle();
  const deepHandler = findTool('start_work_order')!.invoke(
    session.run.state,
    deepArguments,
    { catalog },
  ) as { state: FarmState; code: string; data: unknown };
  let deepOrderId: string | null = null;
  if (deepHandler.code === 'OK') {
    session.run = { ...session.run, state: deepHandler.state };
    const created = (session.run.state as FarmState).workOrders.at(-1)!;
    deepOrderId = created.id;
    await invokeTool(session, 'activate_work_order', {
      workOrderId: created.id,
      machineId: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    await runOrderToCompletion(
      session,
      created.id,
      'row_crop_tractor_150',
      'W-owner',
    );
  }
  const deepOrder = deepOrderId === null
    ? undefined
    : (session.run.state as FarmState).workOrders.find(
        (candidate) => candidate.id === deepOrderId,
      );
  const deepEffect = (deepOrder as any)?.effectData ?? null;
  const fieldAfterDeep = fieldOf(session) as any;

  // no_till forbids a deep-rip pass?
  const noTillRun = await createRun({ seed: '1' });
  const noTillSession = createSession(noTillRun);
  patchField(noTillSession, 'F-001', { tillageSystem: 'no_till', trafficable: true }, { temperatureC: 16, waterMm: 140 });
  const deepNoTill = await invokeTool(noTillSession, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });

  out.relief = {
    tillagePolicy: {
      perTickConstant: TILLAGE_COMPACTION_RELIEF_PER_TICK,
      undefPolicy: policyPlain.compaction,
      conventional: policyConventional.compaction,
      noTill: policyNoTill.compaction,
    },
    deepRip: {
      publicCreateCode: deepCreate.code,
      publicCreateData: deepCreate.data,
      handlerCreateCode: deepHandler.code,
      handlerCreateData: deepHandler.code === 'OK' ? undefined : deepHandler.data,
      effectKind: deepEffect?.kind ?? null,
      effect: deepEffect,
      compactionAfter: fieldAfterDeep?.compaction ?? null,
      deepCompactionAfter: fieldAfterDeep?.deepCompaction ?? null,
      rootingDepthAfter: fieldAfterDeep?.rootingDepthCm ?? null,
      orderStatus: deepOrder?.status ?? null,
    },
    noTillDeepRip: { code: deepNoTill.code, data: deepNoTill.data },
  };
}

// ============================================================================
// 8. Consequence: infiltration modifier + grading factor parity.
// ============================================================================
{
  const waterCell = (compaction01: number) =>
    waterCellTick({
      waterMm: 140,
      precipMm: 20,
      et0Mm: 2,
      fieldCapacityMm: 200,
      wiltingPointMm: 80,
      tile01: 0,
      compaction01,
    });
  out.consequence = {
    infiltration: {
      clean: waterCell(0),
      compacted: waterCell(0.9),
      infiltrationRatio:
        (waterCell(0).infiltrationMm === 0
          ? null
          : waterCell(0.9).infiltrationMm / waterCell(0).infiltrationMm),
    },
    yieldFactorFloor: compactionYieldFactor(1),
    yieldFactorAt042: compactionYieldFactor(0.42),
    gradingFactorCompact09:
      soilGradingQualityFactor({
        soilClass: 'B',
        compaction: 0.9,
        stoneLoad: 0,
        cropId: 'corn',
        waterFilledPoreSpace: 0.5,
        saturation: 0.4,
      }) /
      soilGradingQualityFactor({
        soilClass: 'B',
        compaction: 0,
        stoneLoad: 0,
        cropId: 'corn',
        waterFilledPoreSpace: 0.5,
        saturation: 0.4,
      }),
  };
}

await sleep(1);
console.log(JSON.stringify(out, null, 2));
