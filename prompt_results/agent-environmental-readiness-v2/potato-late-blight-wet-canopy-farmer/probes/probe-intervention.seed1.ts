/**
 * Fixed-seed probe (prompt 65): intervention.
 *
 * Establishes what a fungicide spray and a potato variety actually change:
 *  - `potatoBlightPressure` takes no spray/variety input (weather + rotation
 *    + stage only), so a spray never rewrites the persisted blight pressure.
 *  - A completed fungicide does reduce the generic `infectionPressure` channel.
 *  - The timed protectant window (`potatoBlightTimingAdjustment`) pays only
 *    when the spray lands inside the flowering +/- window.
 *  - The zoned harvest settlement (`settleZonedHarvest`, used by the default
 *    two-zone starting field) has no potato blight branch, so the protectant
 *    timing adjustment is never applied there.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/probes/probe-intervention.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import {
  createClimateSystem,
  dailyWeather,
} from '../../../../src/farmbench/engine/weather.ts';
import {
  potatoBlightPressure,
  potatoBlightQuality,
  potatoBlightTimingAdjustment,
  potatoCureOutcome,
  harvestQualityOverlay,
} from '../../../../src/farmbench/engine/crop-quality.ts';
import { potatoBlightProtectantWindow } from '../../../../src/farmbench/engine/crop-completion.ts';
import { settleZonedHarvest } from '../../../../src/farmbench/engine/crop-zone-commit.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run0 = await createRun({ seed, catalog });

const peakDay = 64;
const w = dailyWeather(seed, peakDay);
const pressureInput = {
  tMinC: w.tMinC,
  tMaxC: w.tMaxC,
  precipMm: w.precipMm,
  stage: 'flowering' as const,
  priorPotatoSeasons: 0,
};

// ---------------------------------------------------------------- 1. helper signatures
const helperSurface = {
  pressureInputKeys: Object.keys(pressureInput),
  pressureAtPeak: potatoBlightPressure(pressureInput),
  qualityAtPeakPressure: potatoBlightQuality(
    potatoBlightPressure(pressureInput),
  ),
  pressureHasNoSprayInput: !Object.keys(pressureInput).some((key) =>
    key.toLowerCase().includes('spray'),
  ),
  pressureHasNoVarietyInput: !Object.keys(pressureInput).some((key) =>
    key.toLowerCase().includes('variet') || key.toLowerCase().includes('resistan'),
  ),
};

// ---------------------------------------------------------------- 2. timed window
const inWindow = potatoBlightTimingAdjustment({
  sprayedProtectant: true,
  blightPressure: 0.8,
  sprayDayOrdinal: 200,
  pressureWindowStartDay: 190,
  pressureWindowEndDay: 214,
});
const missedWindow = potatoBlightTimingAdjustment({
  sprayedProtectant: false,
  blightPressure: 0.8,
  sprayDayOrdinal: 250,
  pressureWindowStartDay: 190,
  pressureWindowEndDay: 214,
});
const protectantWindow = potatoBlightProtectantWindow({
  sprays: [{ productId: 'fungicide-blight', completedOrdinal: 200 }],
  floweringOrdinal: 200,
  blightPressure: 0.8,
});
const lateWindow = potatoBlightProtectantWindow({
  sprays: [{ productId: 'fungicide-blight', completedOrdinal: 250 }],
  floweringOrdinal: 200,
  blightPressure: 0.8,
});

// ---------------------------------------------------------------- 3. spray vs persisted pressure
// Plant a real potato stand on an unzoned field (whole-field path) through the
// dispatcher, then compare one Night tick with and without a completed
// in-window fungicide spray.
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

const unzonedStartingState: FarmState = {
  ...run0.state,
  fields: run0.state.fields.map((field) => {
    const { zones: _zones, zoneSoils: _zoneSoils, ...rest } = field;
    void _zones;
    void _zoneSoils;
    return rest as FarmState['fields'][number];
  }),
};
const plantedState = await plantPotatoStand(unzonedStartingState);

const systems = createStandardSystems({
  climate: createClimateSystem(catalog.climate),
});

function floweringNightState(
  base: FarmState,
  spray: 'none' | 'in-window' | 'late',
): FarmState {
  const sprayTick = ((peakDay - 1) * 4 + 1); // morning tick of the peak day
  const lateSprayTick = ((peakDay - 30) * 4 + 1);
  return {
    ...base,
    clock: {
      ...base.clock,
      yearIndex: 0,
      day: peakDay,
      phase: 'night',
      ticks: (peakDay - 1) * 4 + 3,
    },
    fields: base.fields.map((field) =>
      field.id === 'F-001' && field.cropStand !== undefined
        ? {
            ...field,
            fieldHistory: [
              { cropId: 'potato', yearIndex: 0, yieldPerAcre: 190 },
              { cropId: 'potato', yearIndex: 1, yieldPerAcre: 210 },
            ],
            cropStand: {
              ...field.cropStand,
              stage: 'flowering' as const,
              gddAccrued: 700,
              cumulativeQuality: 0.95,
              qualityAccumulator: null,
            },
          }
        : field,
    ),
    workOrders: [
      ...base.workOrders,
      ...(spray === 'none'
        ? []
        : [
            {
              id: `WO-PROBE-FUNGICIDE-${spray}`,
              operation: 'spray',
              fieldId: 'F-001',
              acres: 40,
              machineId: 'row_crop_tractor_150',
              lastMachineId: 'row_crop_tractor_150',
              operatorId: 'W-owner',
              priority: 1,
              createdTick: 0,
              dueDay: null,
              status: 'complete',
              progressPct: 100,
              totalDistanceKm: 0,
              remainingDistanceKm: 0,
              areaRateAcH: 10,
              startedTick: spray === 'late' ? lateSprayTick - 1 : sprayTick - 1,
              lastProgressTick: spray === 'late' ? lateSprayTick : sprayTick,
              lastProgressHours: 1,
              pausedReason: null,
              pausedDay: null,
              pausedYearIndex: null,
              effectData: {
                kind: 'spray_field',
                productId: 'fungicide-blight',
                rateLPerAcre: 1,
                tankMixIds: [],
              },
            } as never,
          ]),
    ],
  };
}

function nightResult(base: FarmState, spray: 'none' | 'in-window' | 'late') {
  const state = floweringNightState(base, spray);
  const after = runTick(state, systems, { seed }, undefined, {
    validate: false,
  });
  const f = after.fields[0]!;
  return {
    spray,
    persistedBlightPressure: f.cropQuality?.blightPressure ?? null,
    standLeafWetnessHours: f.cropStand?.leafWetnessHours ?? null,
    standInfectionPressure: f.cropStand?.infectionPressure ?? null,
  };
}

const sprayHeadToHead = [
  nightResult(plantedState, 'none'),
  nightResult(plantedState, 'in-window'),
  nightResult(plantedState, 'late'),
];

// ---------------------------------------------------------------- 4. zoned harvest settlement
// The default starting field has two management zones. Settle one mature
// potato zone with a completed fungicide spray inside the protectant window
// and compare it with the whole-field timing adjustment.
const zonedState = plantedState; // unzoned arm for shape; now build a zoned arm
const zonedPlantingBase: FarmState = {
  ...run0.state,
  clock: {
    ...run0.state.clock,
    yearIndex: 0,
    day: 110,
    phase: 'morning',
    ticks: 109 * 4,
  },
  inventory: [
    ...run0.state.inventory,
    {
      id: 'L-PROBE-SEED-POTATO-Z',
      productId: 'seed-potato',
      quantity: 2200 * 40,
      unit: 'lb',
      valueCents: 2200 * 40 * 100,
    },
  ],
};
const zonedPlanted = await plantPotatoStand(zonedPlantingBase);
const zonedField = zonedPlanted.fields[0]!;
const zonedStand = (zonedField.zones ?? [])[0]?.cropStand;
const crop = catalog.crops.crops.find((c) => c.id === 'potato')!;
const zonedSettlement = (() => {
  if (zonedStand === undefined) return null;
  const zone = (zonedField.zones ?? [])[0]!;
  const matureStand = {
    ...zonedStand,
    stage: 'mature' as const,
    gddAccrued: 1350,
    cumulativeQuality: 0.9,
    predictedFloweringDay: 60,
  };
  const sprayOrdinal = matureStand.plantingYear * 365 + 60;
  const stateWithSpray: FarmState = {
    ...zonedPlanted,
    clock: {
      ...zonedPlanted.clock,
      yearIndex: 0,
      day: 240,
      phase: 'afternoon',
      ticks: 239 * 4 + 1,
    },
    workOrders: [
      ...zonedPlanted.workOrders,
      {
        id: 'WO-PROBE-ZONED-FUNGICIDE',
        operation: 'spray',
        fieldId: zonedField.id,
        acres: zone.acres,
        machineId: 'row_crop_tractor_150',
        lastMachineId: 'row_crop_tractor_150',
        operatorId: 'W-owner',
        priority: 1,
        createdTick: 0,
        dueDay: null,
        status: 'complete',
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 10,
        startedTick: sprayOrdinal * 4 - 1,
        lastProgressTick: sprayOrdinal * 4 + 1,
        lastProgressHours: 1,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        effectData: {
          kind: 'spray_field',
          productId: 'fungicide-blight',
          rateLPerAcre: 1,
          tankMixIds: [],
        },
      } as never,
    ],
  };
  const settle = (withSpray: boolean) =>
    settleZonedHarvest({
      state: withSpray ? stateWithSpray : zonedPlanted,
      order: {
        id: 'WO-PROBE-ZONED-HARVEST',
        operation: 'harvest',
        fieldId: zonedField.id,
        acres: zone.acres,
        machineId: 'potato_harvester_2row',
        lastMachineId: 'potato_harvester_2row',
        operatorId: 'W-owner',
        priority: 1,
        createdTick: 0,
        dueDay: null,
        status: 'in_progress',
        progressPct: 50,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 2,
        startedTick: 0,
        lastProgressTick: 2,
        lastProgressHours: 2,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        effectData: { kind: 'harvest_crop', cropId: 'potato' },
      } as never,
      field: zonedField,
      zone: { ...zone, cropStand: matureStand },
      stand: matureStand,
      crop,
      acres: zone.acres,
      referencePriceCentsPerUnit: 1200,
      clock: { ...zonedPlanted.clock, day: 240, phase: 'afternoon' },
      seed,
    });
  const withSpray = settle(true);
  const withoutSpray = settle(false);
  return {
    zoneId: zone.id,
    acres: zone.acres,
    withSpray: {
      sprayedProtectant: withSpray.sprayedProtectant,
      diseasePressure: withSpray.diseasePressure,
      valueFactor: withSpray.valueFactor,
      gradeCeiling: withSpray.gradeCeiling,
    },
    withoutSpray: {
      sprayedProtectant: withoutSpray.sprayedProtectant,
      diseasePressure: withoutSpray.diseasePressure,
      valueFactor: withoutSpray.valueFactor,
      gradeCeiling: withoutSpray.gradeCeiling,
    },
    sprayChangesZonedValueFactor:
      Math.abs(withSpray.valueFactor - withoutSpray.valueFactor) > 1e-9,
    wholeFieldTimingAdjustmentAtSamePressure: potatoBlightTimingAdjustment({
      sprayedProtectant: true,
      blightPressure: 0.8,
      sprayDayOrdinal: sprayOrdinal,
      pressureWindowStartDay: sprayOrdinal - 10,
      pressureWindowEndDay: sprayOrdinal + 14,
    }),
  };
})();

// ---------------------------------------------------------------- 5. cure outcome chain
const cureInputs = {
  soilTempC: 12,
  daysDelayed: 3,
  blightPressure: 0.8,
  cumulativeQuality: 0.6,
};
const cureChain = {
  cure: potatoCureOutcome(cureInputs),
  harvestQualityOverlayNoBlight: harvestQualityOverlay({
    cropId: 'potato',
    stand: {
      plantingYear: 0,
      plantingDay: 110,
      cumulativeQuality: 0.6,
      qualityHistory: [],
      yieldUnit: 'cwt',
      gddTarget: 1350,
      stage: 'mature',
    } as never,
    field: {
      ...zonedField,
      cropQuality: { cropId: 'potato', blightPressure: 0.1 },
    } as never,
    daysDelayed: 3,
    yearIndex: 0,
    day: 240,
    harvestMoisturePct: null,
    rainDamagePct: 0,
    daysBeforeMaturity: 0,
  }),
  harvestQualityOverlayBlight: harvestQualityOverlay({
    cropId: 'potato',
    stand: {
      plantingYear: 0,
      plantingDay: 110,
      cumulativeQuality: 0.6,
      qualityHistory: [],
      yieldUnit: 'cwt',
      gddTarget: 1350,
      stage: 'mature',
    } as never,
    field: {
      ...zonedField,
      cropQuality: { cropId: 'potato', blightPressure: 0.8 },
    } as never,
    daysDelayed: 3,
    yearIndex: 0,
    day: 240,
    harvestMoisturePct: null,
    rainDamagePct: 0,
    daysBeforeMaturity: 0,
  }),
};
void zonedState;

const out = {
  seed,
  helperSurface,
  timedWindow: {
    inWindow,
    missedWindow,
    protectantWindow,
    lateWindow,
  },
  sprayHeadToHead,
  zonedHarvestSettlement: zonedSettlement,
  cureChain: {
    cure: cureChain.cure,
    overlayWithoutBlight: {
      valueFactor: cureChain.harvestQualityOverlayNoBlight.valueFactor,
      grade: cureChain.harvestQualityOverlayNoBlight.grade,
    },
    overlayWithBlight: {
      valueFactor: cureChain.harvestQualityOverlayBlight.valueFactor,
      grade: cureChain.harvestQualityOverlayBlight.grade,
    },
  },
};
console.log(JSON.stringify(out, null, 2));
