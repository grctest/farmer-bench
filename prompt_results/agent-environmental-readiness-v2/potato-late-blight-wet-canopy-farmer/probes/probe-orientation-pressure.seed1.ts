/**
 * Fixed-seed probe (prompt 65): orientation + pressure.
 *
 * Establishes that (a) mild wet-canopy days on seed 1 produce a non-zero
 * `potatoBlightPressure`, (b) rotation memory raises that pressure, (c) the
 * agronomy Night pass persists the same value into `field.cropQuality`, and
 * (d) the public readouts (`get_field_status`, `get_observation`) expose
 * wet-canopy hours, prior potato history and persisted blight pressure before
 * a treatment decision.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/probes/probe-orientation-pressure.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import { createClimateSystem, dailyWeather } from '../../../../src/farmbench/engine/weather.ts';
import { potatoBlightPressure } from '../../../../src/farmbench/engine/crop-quality.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run0 = await createRun({ seed, catalog });

// ---------------------------------------------------------------- 1. weather calendar
const calendar = [];
for (let day = 1; day <= 365; day++) {
  const w = dailyWeather(seed, day);
  calendar.push({
    day,
    tMinC: Math.round(w.tMinC * 10) / 10,
    tMaxC: Math.round(w.tMaxC * 10) / 10,
    meanC: Math.round(((w.tMinC + w.tMaxC) / 2) * 10) / 10,
    precipMm: Math.round(w.precipMm * 10) / 10,
    floweringPressure: potatoBlightPressure({
      tMinC: w.tMinC,
      tMaxC: w.tMaxC,
      precipMm: w.precipMm,
      stage: 'flowering',
      priorPotatoSeasons: 0,
    }),
  });
}
const wetMild = calendar.filter((row) => row.floweringPressure >= 0.5);
const wetMildPeak = [...calendar].sort(
  (a, b) => b.floweringPressure - a.floweringPressure,
)[0];

// ---------------------------------------------------------------- 2. rotation memory
const rotationDays = wetMild.slice(0, 5).map((row) => {
  const w = dailyWeather(seed, row.day);
  return {
    day: row.day,
    seasons0: potatoBlightPressure({
      tMinC: w.tMinC,
      tMaxC: w.tMaxC,
      precipMm: w.precipMm,
      stage: 'flowering',
      priorPotatoSeasons: 0,
    }),
    seasons3: potatoBlightPressure({
      tMinC: w.tMinC,
      tMaxC: w.tMaxC,
      precipMm: w.precipMm,
      stage: 'flowering',
      priorPotatoSeasons: 3,
    }),
  };
});

const stageProfile = (
  ['planted', 'emergence', 'vegetative', 'flowering', 'grain_fill', 'mature'] as const
).map((stage) => {
  const w = dailyWeather(seed, wetMildPeak.day);
  return {
    stage,
    pressure: potatoBlightPressure({
      tMinC: w.tMinC,
      tMaxC: w.tMaxC,
      precipMm: w.precipMm,
      stage,
      priorPotatoSeasons: 0,
    }),
  };
});

// ---------------------------------------------------------------- 3. Night pass persists pressure
// Plant a real potato stand through the public dispatcher, then move it to
// flowering so the Night agronomy pass has a valid canopy to price. The
// rotation history is injected as persisted state (as after prior seasons).
async function plantPotatoStand(baseState: FarmState): Promise<FarmState> {
  const plantingDay = 110;
  const field0 = baseState.fields[0]!;
  const staged: FarmState = {
    ...baseState,
    clock: {
      ...baseState.clock,
      yearIndex: 0,
      day: plantingDay,
      phase: 'morning',
      ticks: (plantingDay - 1) * 4,
    },
    inventory: [
      ...baseState.inventory,
      {
        id: 'L-PROBE-SEED-POTATO',
        productId: 'seed-potato',
        quantity: Math.ceil(2200 * field0.acres),
        unit: 'lb',
        valueCents: Math.ceil(2200 * field0.acres) * 100,
      },
    ],
  };
  let working = { ...run0, state: staged };
  const session = createSession(working);
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operation: 'plant',
  });
  const plant = await invokeTool(session, 'plant_field', {
    fieldId: field0.id,
    cropId: 'potato',
    seed_units: Math.ceil(2200 * field0.acres),
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  if (plant.code !== 'OK' && plant.code !== 'QUEUED') {
    throw new Error(`potato plant failed: ${plant.code} ${JSON.stringify(plant.data)}`);
  }
  working = session.run;
  for (let i = 0; i < 8; i += 1) {
    working = endPhase(working, undefined, undefined, { validate: false });
    if (
      (working.state.workOrders ?? []).some(
        (order) => order.operation === 'plant' && order.status === 'complete',
      )
    ) {
      break;
    }
  }
  return working.state;
}

function floweringPotatoState(base: FarmState, day: number): FarmState {
  return {
    ...base,
    clock: {
      ...base.clock,
      yearIndex: 0,
      day,
      phase: 'night',
      ticks: (day - 1) * 4 + 3,
    },
    fields: base.fields.map((field) =>
      field.id === 'F-001'
        ? {
            ...field,
            fieldHistory: [
              { cropId: 'potato', yearIndex: 0, yieldPerAcre: 190 },
              { cropId: 'potato', yearIndex: 1, yieldPerAcre: 210 },
            ],
            ...(field.cropStand === undefined
              ? {}
              : {
                  cropStand: {
                    ...field.cropStand,
                    stage: 'flowering' as const,
                    gddAccrued: 700,
                    cumulativeQuality: 0.95,
                    qualityAccumulator: null,
                  },
                }),
            ...(field.zones === undefined
              ? {}
              : {
                  zones: field.zones.map((zone) =>
                    zone.cropStand === undefined
                      ? zone
                      : {
                          ...zone,
                          cropStand: {
                            ...zone.cropStand,
                            stage: 'flowering' as const,
                            gddAccrued: 700,
                            cumulativeQuality: 0.95,
                            qualityAccumulator: null,
                          },
                        },
                  ),
                }),
          }
        : field,
    ),
  };
}

const plantedState = await plantPotatoStand(run0.state);
// Parallel whole-field arm: strip the two management zones so the field-level
// `cropStand` path runs (this is what a farm without management zones uses).
const unzonedStartingState: FarmState = {
  ...run0.state,
  fields: run0.state.fields.map((field) => {
    const { zones: _zones, zoneSoils: _zoneSoils, ...rest } = field;
    void _zones;
    void _zoneSoils;
    return rest as FarmState['fields'][number];
  }),
};
const plantedWholeFieldState = await plantPotatoStand(unzonedStartingState);
const dryDay = calendar.find((row) => row.floweringPressure === 0)!.day;
const systems = createStandardSystems({
  climate: createClimateSystem(catalog.climate),
});

const peak = wetMildPeak;

async function runArm(
  label: 'zoned' | 'whole-field',
  base: FarmState,
) {
  const nightState = floweringPotatoState(base, peak.day);
  const afterNight = runTick(nightState, systems, { seed }, undefined, {
    validate: false,
  });
  const statusState: FarmState = {
    ...afterNight,
    clock: { ...afterNight.clock, phase: 'morning', ticks: peak.day * 4 },
  };
  const statusSession = createSession({ ...run0, state: statusState });
  const status = await invokeTool(statusSession, 'get_field_status', {
    fieldId: 'F-001',
  });
  const statusRow = (status.data as any)?.fields?.[0] ?? status.data;
  const obsSession = createSession({ ...run0, state: statusState });
  const observation = await invokeTool(obsSession, 'get_observation', {});
  const obsRow = (observation.data as any)?.fields?.find(
    (field: any) => field.id === 'F-001',
  );
  return {
    label,
    nightPass: {
      day: peak.day,
      purePressure: potatoBlightPressure({
        tMinC: dailyWeather(seed, peak.day).tMinC,
        tMaxC: dailyWeather(seed, peak.day).tMaxC,
        precipMm: dailyWeather(seed, peak.day).precipMm,
        stage: 'flowering',
        priorPotatoSeasons: 2,
      }),
      persistedCropQuality: afterNight.fields[0]?.cropQuality ?? null,
    },
    getFieldStatus: {
      code: status.code,
      blightPressure: statusRow?.blightPressure ?? null,
      cropQuality: statusRow?.cropQuality ?? null,
      leafWetnessHours: statusRow?.leafWetnessHours ?? null,
      infectionPressure: statusRow?.infectionPressure ?? null,
      rotationPathogenPressure: statusRow?.rotationPathogenPressure ?? null,
      fieldHistory: statusRow?.fieldHistory ?? null,
      zones: statusRow?.zones ?? null,
    },
    getObservation: {
      code: observation.code,
      leafWetnessHours: obsRow?.leafWetnessHours ?? null,
      infectionPressure: obsRow?.infectionPressure ?? null,
      cureForecast: obsRow?.cureForecast ?? null,
    },
  };
}

const out = {
  seed,
  standShape: (() => {
    const pf = plantedState.fields[0]!;
    return {
      defaultField: {
        hasFieldStand: pf.cropStand !== undefined,
        zoneCount: (pf.zones ?? []).length,
        zoneStands: (pf.zones ?? []).map((zone) => ({
          zoneId: zone.id,
          cropId: zone.cropStand?.cropId ?? null,
          stage: zone.cropStand?.stage ?? null,
        })),
      },
      wholeFieldArm: {
        hasFieldStand: plantedWholeFieldState.fields[0]?.cropStand !== undefined,
        zoneCount: (plantedWholeFieldState.fields[0]?.zones ?? []).length,
      },
    };
  })(),
  calendar: {
    peakDay: peak.day,
    peakWeather: { tMinC: peak.tMinC, tMaxC: peak.tMaxC, precipMm: peak.precipMm },
    peakFloweringPressure: peak.floweringPressure,
    dryReferenceDay: dryDay,
    wetMildDays50Plus: wetMild.length,
    wetMildDays20Plus: calendar.filter((row) => row.floweringPressure >= 0.2).length,
  },
  rotationMemory: rotationDays,
  stageProfile,
  arms: [
    await runArm('zoned', plantedState),
    await runArm('whole-field', plantedWholeFieldState),
  ],
};
console.log(JSON.stringify(out, null, 2));
