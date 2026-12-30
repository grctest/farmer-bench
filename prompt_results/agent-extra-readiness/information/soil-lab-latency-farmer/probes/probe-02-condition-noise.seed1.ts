/**
 * Fixed-seed (seed 1) probe for sampling-condition uncertainty and noisy
 * readings (engine + dispatcher, including IDW precision-grid).
 *
 * Run: bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-02-condition-noise.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  createSoilTestRecord,
  interpolateSoilTestIdw,
  soilTestNitrateCredit,
} from '../../../../../src/farmbench/engine/soil-test.ts';

const seed = '1';
const out: Record<string, any> = { seed };

const baseRun = await createRun({ seed });
const baseState: any = baseRun.state;
const field = baseState.fields[0];
const clock = {
  yearIndex: baseState.clock.yearIndex,
  day: baseState.clock.day,
  phase: baseState.clock.phase,
  ticks: baseState.clock.ticks,
};
const cleanConditions = {
  daysSinceFertilizerApplication: null,
  daysSinceManureApplication: null,
  waterContentFraction: 0.14,
  saturationFraction: 0.4,
  precipitationPastSevenDaysMm: 0,
  precipitationHistoryDays: 0,
};

const variants = {
  clean: cleanConditions,
  recentFertilizer: { ...cleanConditions, daysSinceFertilizerApplication: 3 },
  recentManure: { ...cleanConditions, daysSinceManureApplication: 1 },
  waterlogged: { ...cleanConditions, waterFilledPoreSpace: 0.95 },
  heavyRain: {
    ...cleanConditions,
    precipitationPastSevenDaysMm: 60,
    precipitationHistoryDays: 7,
  },
};

// ---------- Pure engine: condition effect on reading, warnings and credit ----------
out.engine = Object.fromEntries(
  Object.entries(variants).map(([name, conditions]) => {
    const record = createSoilTestRecord({
      id: 'ST-ENGINE-1',
      fieldId: field.id,
      acres: field.acres,
      soil: field.soil,
      clock,
      seed,
      samplingMode: 'standard',
      widthM: field.widthM,
      lengthM: field.lengthM,
      samplingConditions: conditions,
    });
    return [
      name,
      {
        uncertaintyMultiplier: record.uncertaintyMultiplier,
        warnings: record.warnings?.map((w: any) => ({
          cause: w.cause,
          invalidatedAnalytes: w.invalidatedAnalytes,
        })),
        invalidatedAnalytes: record.invalidatedAnalytes,
        composites: record.composites.map((c: any) => ({
          nitrateNitrogenPpm: c.analytes.nitrateNitrogenPpm,
          ammoniumNitrogenPpm: c.analytes.ammoniumNitrogenPpm,
          ph: c.analytes.ph,
          phosphorusPpm: c.analytes.phosphorusPpm,
          potassiumPpm: c.analytes.potassiumPpm,
          organicMatterPct: c.analytes.organicMatterPct,
        })),
        nitrateCredit: soilTestNitrateCredit(record, clock, false),
      },
    ];
  }),
);

// Reachability of state-derived conditions at seed 1
out.stateDerivedConditionReachability = {
  waterFilledPoreSpaceMax:
    field.soil.fieldCapacityMm / 1000 / field.soil.saturation,
  waterloggingThreshold: 0.9,
  waterloggingReachableAtSeed1:
    field.soil.fieldCapacityMm / 1000 / field.soil.saturation > 0.9,
  note: 'soil.waterMm is invariant-bounded to fieldCapacityMm; WFPS max is fieldCapacity/saturation/1000',
};

// ---------- Dispatcher: differing state-derived conditions at seed 1 ----------
async function advanceOneDay(s: any): Promise<void> {
  const day = s.run.state.clock.day;
  const year = s.run.state.clock.yearIndex;
  let guard = 0;
  while (
    s.run.state.clock.day === day &&
    s.run.state.clock.yearIndex === year &&
    guard++ < 20
  ) {
    if (s.reflectionPhase) await invokeTool(s, 'end_day');
    else await invokeTool(s, 'end_phase');
  }
  if (s.reflectionPhase) await invokeTool(s, 'end_day');
}

const cleanRun = await createRun({ seed });
const cleanSession = createSession(cleanRun);
await advanceOneDay(cleanSession);
const cleanTest: any = await invokeTool(cleanSession, 'soil_test', {
  fieldId: 'F-001',
});
const cleanRecord = cleanSession.run.state.fields[0].soilTests?.at(-1);

// Second session: a real completed fertilizer order is required for the
// state-derived condition. Seed 1 owns no spreader so the order cannot complete
// through activate_work_order; we create the order via the public tool and
// flip only its status/tick to simulate the completed application.
const fertRun = await createRun({ seed });
const fertSession = createSession(fertRun);
const order: any = await invokeTool(fertSession, 'order_input', {
  product: 'fertilizer-n',
  quantity: 500,
});
await advanceOneDay(fertSession);
const applied: any = await invokeTool(fertSession, 'fertilise_field', {
  fieldId: 'F-001',
  product_id: 'fertilizer-n',
  rate_lb_ac: 10,
});
const woId = applied.data?.id ?? fertSession.run.state.workOrders.at(-1)?.id;
const curTick = fertSession.run.state.clock.ticks;
const patchedState: any = {
  ...fertSession.run.state,
  workOrders: fertSession.run.state.workOrders.map((wo: any) =>
    wo.id === woId
      ? { ...wo, status: 'complete', lastProgressTick: curTick }
      : wo,
  ),
};
const fertPatchedSession = createSession({
  ...fertRun,
  state: patchedState,
});
const fertTest: any = await invokeTool(fertPatchedSession, 'soil_test', {
  fieldId: 'F-001',
});
const fertRecord = fertPatchedSession.run.state.fields[0].soilTests?.at(-1);

const summarize = (test: any, record: any) => ({
  code: test.code,
  turnOrderCode: order.code,
  appliedCode: applied.code,
  uncertaintyMultiplier: test.data?.uncertaintyMultiplier,
  warnings: test.data?.warnings?.map((w: any) => w.cause),
  invalidatedAnalytes: test.data?.invalidatedAnalytes,
  storedConditions: record?.samplingConditions,
  storedComposites: record?.composites?.map((c: any) => ({
    nitrateNitrogenPpm: c.analytes.nitrateNitrogenPpm,
    phosphorusPpm: c.analytes.phosphorusPpm,
    ph: c.analytes.ph,
    organicMatterPct: c.analytes.organicMatterPct,
    ammoniumNitrogenPpm: c.analytes.ammoniumNitrogenPpm,
    potassiumPpm: c.analytes.potassiumPpm,
  })),
});

out.dispatcher = {
  clean: summarize(cleanTest, cleanRecord),
  recentCompletedFertilizer: summarize(fertTest, fertRecord),
  sameSeedSameDayReadingsDiffer:
    JSON.stringify(cleanRecord?.composites) !==
    JSON.stringify(fertRecord?.composites),
};

// ---------- Dispatcher: precision-grid IDW raster (pending then available) ----------
const gridRun = await createRun({ seed });
const gridSession = createSession(gridRun);
const gridTest: any = await invokeTool(gridSession, 'soil_test', {
  fieldId: 'F-001',
  samplingMode: 'precision_grid',
});
const pendingReport: any = await invokeTool(gridSession, 'get_soil_report');
const pendingTest = pendingReport.data[0].tests?.[0];
const gridRecord = gridSession.run.state.fields[0].soilTests?.[0];
const directIdw = gridRecord
  ? interpolateSoilTestIdw(
      gridRecord.composites,
      gridSession.run.state.fields[0].widthM,
      gridSession.run.state.fields[0].lengthM,
      5,
      5,
      gridRecord.invalidatedAnalytes ?? [],
    )
  : null;
out.precisionGrid = {
  code: gridTest.code,
  compositeCount: gridTest.data?.compositeCount,
  costCents: gridTest.data?.costCents,
  turnaroundBusinessDays: gridTest.data?.turnaroundBusinessDays,
  pendingResponseKeys: Object.keys(gridTest.data ?? {}),
  pendingReportStatus: pendingTest?.status,
  pendingHasComposites: pendingTest?.composites !== undefined,
  pendingHasIdwSurface: pendingTest?.idwSurface !== undefined,
  pendingPrescriptionsPending: gridTest.data?.prescriptionsPending,
};
while (gridSession.run.state.clock.day < gridTest.data.availableAt.day) {
  await advanceOneDay(gridSession);
}
const availableReport: any = await invokeTool(gridSession, 'get_soil_report');
const availableTest = availableReport.data[0].tests?.[0];
out.precisionGrid.availableStatus = availableTest?.status;
out.precisionGrid.idwSurface = availableTest?.idwSurface
  ? {
      points: availableTest.idwSurface.points.length,
      firstPoint: availableTest.idwSurface.points[0],
      lastPoint: availableTest.idwSurface.points.at(-1),
      matchesDirectEngine:
        JSON.stringify(availableTest.idwSurface.points) ===
        JSON.stringify(directIdw),
    }
  : null;
const fieldStatus: any = await invokeTool(gridSession, 'get_field_status', {
  fieldId: 'F-001',
});
const fstatus = Array.isArray(fieldStatus.data)
  ? fieldStatus.data[0]
  : fieldStatus.data?.fields?.[0] ?? fieldStatus.data;
out.precisionGrid.managementZones = fstatus?.managementZones ?? null;
out.precisionGrid.prescriptions = fstatus?.prescriptions ?? null;

console.log(JSON.stringify(out, null, 2));
