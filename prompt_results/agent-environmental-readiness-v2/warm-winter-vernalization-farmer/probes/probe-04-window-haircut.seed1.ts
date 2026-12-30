/**
 * Fixed-seed probe for prompt 60 (warm-winter vernalization farmer),
 * stage 4 provisional haircut: does the planting-window winter-survival /
 * vernalization haircut reach yield potential and final grade, or is it
 * published but uncalled?
 *
 * Also checks the harvest-horizon gate: a 365-day run cannot reach the
 * year-offset (year_offset = 1) winter-wheat harvest.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-04-window-haircut.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  CALIBRATED_PLANTING_WINDOWS,
  calibratedPlantingYieldFactor,
} from '../../../../src/farmbench/engine/timing-curves.ts';
import {
  janDayOfYearFromRunDay,
  runDayFromJanDayOfYear,
} from '../../../../src/farmbench/core/calendar.ts';
import { harvestGrade } from '../../../../src/farmbench/engine/harvest.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const field = run.state.fields[0];
if (field === undefined) throw new Error('missing starting field');
const seedUnits = 1350000 * field.acres;

// ---------------------------------------------------------------- 1. published window factor
const winterWindow = CALIBRATED_PLANTING_WINDOWS.winter_wheat;
const factorTable = [240, 250, 263, 264, 270, 275, 276, 280, 290, 309, 320].map(
  (janDay) => ({
    janDay,
    runDay: runDayFromJanDayOfYear(janDay),
    factor: calibratedPlantingYieldFactor('winter_wheat', janDay),
  }),
);
out.plantingWindow = winterWindow;
out.calibratedPlantingYieldFactorTable = factorTable;
out.janDayConversion = {
  'Jan 244 (Sep 1 optimal start)': janDayOfYearFromRunDay(
    runDayFromJanDayOfYear(244),
  ),
  'Jan 263 (Sep 20 optimal end)': janDayOfYearFromRunDay(
    runDayFromJanDayOfYear(263),
  ),
};

// ---------------------------------------------------------------- 2. plant early vs late and read the stand
async function plantWinterWheatAt(runDay: number) {
  const staged: FarmState = {
    ...run.state,
    clock: { yearIndex: 0, day: runDay, phase: 'morning', ticks: (runDay - 1) * 4 },
    inventory: [
      ...run.state.inventory,
      {
        id: 'L-PROBE-SEED-WW',
        productId: 'seed-winter_wheat',
        quantity: seedUnits,
        unit: 'seeds',
        valueCents: Math.round(seedUnits),
      },
    ],
  };
  let working = { ...run, state: staged };
  const session = createSession(working);
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operation: 'plant',
  });
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: field.id,
    cropId: 'winter_wheat',
    seed_units: seedUnits,
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  working = session.run;
  for (let i = 0; i < 6; i += 1) {
    working = endPhase(working, undefined, undefined, { validate: false });
    if (
      (working.state.workOrders ?? []).some(
        (order) => order.operation === 'plant' && order.status === 'complete',
      )
    ) {
      break;
    }
  }
  const current = working.state.fields[0] as any;
  const zoneStands = (current.zones ?? []).map((zone: any) => ({
    zoneId: zone.id,
    cropId: zone.cropStand?.cropId ?? null,
    stage: zone.cropStand?.stage ?? null,
    plantingFitness: zone.cropStand?.plantingFitness ?? null,
    yieldPotentialPerAcre: zone.cropStand?.yieldPotentialPerAcre ?? null,
    gddTarget: zone.cropStand?.gddTarget ?? null,
    vernalizationIncluded: zone.cropStand?.vernalizationIncluded ?? null,
    vernalizationHours: zone.cropStand?.vernalizationHours ?? null,
  }));
  return {
    runDay,
    janDay: janDayOfYearFromRunDay(runDay),
    plantCode: plant.code,
    plantData:
      plant.code === 'OK'
        ? {
            id: (plant.data as any).id,
            status: (plant.data as any).status,
          }
        : plant.data,
    zoneStands,
    working,
  };
}

const optimalPlanting = await plantWinterWheatAt(runDayFromJanDayOfYear(250));
const latePlanting = await plantWinterWheatAt(runDayFromJanDayOfYear(309));
out.optimalPlanting = {
  runDay: optimalPlanting.runDay,
  janDay: optimalPlanting.janDay,
  plantCode: optimalPlanting.plantCode,
  zoneStands: optimalPlanting.zoneStands,
};
out.latePlanting = {
  runDay: latePlanting.runDay,
  janDay: latePlanting.janDay,
  plantCode: latePlanting.plantCode,
  zoneStands: latePlanting.zoneStands,
};

// ---------------------------------------------------------------- 3. grade path never reads the haircut
out.harvestGradeInputs = {
  signature: 'harvestGrade(moisturePct, testWeightLbPerBu, ...)',
  dryGood: harvestGrade(12.5, 60),
  dryLight: harvestGrade(12.5, 50),
  wet: harvestGrade(20, 60),
  note:
    'harvestGrade takes only moisture and test weight; plantingFitness and vernalizationHours never enter the grade computation.',
};

// ---------------------------------------------------------------- 4. harvest-horizon gate
function matureWinterWheatState(
  base: FarmState,
  clock: { yearIndex: number; day: number; phase: 'morning'; ticks: number },
): FarmState {
  return {
    ...base,
    clock,
    fields: base.fields.map((candidate, index) => {
      if (index !== 0) return candidate;
      const zones = ((candidate as any).zones ?? []).map((zone: any) => {
        const stand = zone.cropStand;
        if (stand === undefined) return zone;
        return {
          ...zone,
          cropStand: {
            ...stand,
            stage: 'mature' as const,
            gddAccrued: stand.gddTarget,
            vernalizationHours: 600,
            cumulativeQuality: 0.85,
            dailyQuality: 0.85,
          },
        };
      });
      return { ...candidate, zones };
    }) as unknown as FarmState['fields'],
  };
}

const matureYear0 = matureWinterWheatState(latePlanting.working.state, {
  yearIndex: 0,
  day: 250,
  phase: 'morning',
  ticks: 249 * 4,
});
{
  const session = createSession({ ...run, state: matureYear0 });
  const attempt = await invokeTool(session, 'harvest_field', {
    fieldId: field.id,
    trafficOverride: true,
  });
  const data = (attempt.data ?? {}) as Record<string, any>;
  out.harvestAttemptYear0 = {
    code: attempt.code,
    requiredHorizonDays: data['requiredHorizonDays'] ?? null,
    horizonDays: data['horizonDays'] ?? null,
    yearOffset: data['yearOffset'] ?? null,
    window: data['window'] ?? null,
    reason: data['reason'] ?? null,
  };
}

const year1HarvestDay = runDayFromJanDayOfYear(192);
const matureYear1 = matureWinterWheatState(latePlanting.working.state, {
  yearIndex: 1,
  day: year1HarvestDay,
  phase: 'morning',
  ticks: (365 + year1HarvestDay - 1) * 4,
});
{
  const session = createSession({ ...run, state: matureYear1 });
  const attempt = await invokeTool(session, 'harvest_field', {
    fieldId: field.id,
    trafficOverride: true,
  });
  out.harvestAttemptYear1 = {
    code: attempt.code,
    isWindowBlocked: attempt.code === 'OUTSIDE_HARVEST_WINDOW',
    data: attempt.code === 'OK' ? { id: (attempt.data as any).id } : attempt.data,
  };
}

console.log(JSON.stringify(out, null, 2));
