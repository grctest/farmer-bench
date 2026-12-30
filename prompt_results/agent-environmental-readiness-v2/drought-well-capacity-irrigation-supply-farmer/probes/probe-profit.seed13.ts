/**
 * Fixed-seed profit probe for the drought well-capacity irrigation-supply
 * farmer lens (prompt 64), stage 5.
 *
 * Seed "13" naturally triggers the catalog `drought` event on day 127
 * evening in year 0 (the same roll `createEventSystem` uses). Because a full
 * 1460-tick dispatcher year costs ~1.5 s per phase in this sandbox, the probe
 * runs a genuine dispatcher-created corn field through a 28-phase (7-day)
 * flowering window, comparing a high-severity drought event against a
 * no-drought counterfactual on the same seed, weather and soil, then prices
 * the realized yield at the seed's corn price.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer/probes/probe-profit.seed13.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { uniform, rngPhaseCoordinate } from '../../../../src/farmbench/core/rng.ts';
import { TICKS_PER_CROP_YEAR } from '../../../../src/farmbench/core/calendar.ts';
import { biologicalYield, harvestedYield } from '../../../../src/farmbench/engine/yield.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '13';
const FIELD_ID = 'F-001';
const PLANT_DAY = 115;
const WINDOW_DAY = 200;
const DROUGHT_LENGTH_PHASES = 28;
const WINDOW_PHASES = 28;

const out: Record<string, unknown> = { seed: SEED, fieldId: FIELD_ID };

// ---------------------------------------------------------------- natural drought roll
const droughtAnnualProbability = 0.12;
const tickProbability = 1 - (1 - droughtAnnualProbability) ** (1 / TICKS_PER_CROP_YEAR);
const phases = ['morning', 'afternoon', 'evening', 'night'] as const;
const naturalDroughtHits: { day: number; phase: string }[] = [];
for (let day = 1; day <= 365; day += 1) {
  for (const phase of phases) {
    const roll = uniform(
      SEED,
      'events',
      day,
      rngPhaseCoordinate(0, phase, 'event', 'drought'),
      0,
    );
    if (roll < tickProbability) naturalDroughtHits.push({ day, phase });
  }
}
out.naturalDroughtRoll = {
  annualProbability: droughtAnnualProbability,
  tickProbability,
  hits: naturalDroughtHits,
};

// ---------------------------------------------------------------- genuine planted corn field
const run0 = await createRun({ seed: SEED });
let session = createSession(run0);
const buy = await invokeTool(session, 'buy_water_right', {
  fieldId: FIELD_ID,
  sourceId: 'domestic_well',
  years: 1,
});
await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const presetup: FarmState = {
  ...session.run.state,
  clock: { yearIndex: 0, day: PLANT_DAY, phase: 'morning', ticks: (PLANT_DAY - 1) * 4 },
  inventory: [
    ...session.run.state.inventory,
    {
      id: 'L-PROBE-CORN-SEED',
      productId: 'seed-corn',
      quantity: 1_340_000,
      unit: 'seeds',
      valueCents: 1_340_000,
    },
  ],
};
session = createSession({ ...session.run, state: presetup });
const plant = await invokeTool(session, 'plant_field', {
  fieldId: FIELD_ID,
  cropId: 'corn',
  seedUnits: 1_340_000,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
let plantedRun = session.run;
for (let i = 0; i < 6 && plantedRun.state.fields[0]?.cropStand === undefined && (plantedRun.state.fields[0]?.zones ?? []).every((zone) => zone.cropStand === undefined); i += 1) {
  plantedRun = endPhase(plantedRun);
}
const plantedField = plantedRun.state.fields[0]!;
out.setup = {
  buyCode: buy.code,
  plantCode: plant.code,
  plantedStand: plantedField.cropStand?.stage ?? null,
  zoneStands: (plantedField.zones ?? []).map((zone) => zone.cropStand?.stage ?? null),
  zoneCount: (plantedField.zones ?? []).length,
};

// Dispatcher-read corn price for the cash translation.
const priceSession = createSession(plantedRun);
const prices = await invokeTool(priceSession, 'get_market_prices', {});
const cornPriceCentsPerBu = Number(
  (prices.data as { pricesCents?: Record<string, number> })?.pricesCents?.['corn'] ?? 460,
);

function forceFlowering(state: FarmState, keepZones: boolean): FarmState {
  return {
    ...state,
    clock: { yearIndex: 0, day: WINDOW_DAY, phase: 'morning', ticks: (WINDOW_DAY - 1) * 4 },
    fields: state.fields.map((field) => {
      if (field.id !== FIELD_ID) return field;
      const zoneStands = field.zones ?? [];
      const avgPotential =
        zoneStands.length === 0
          ? (field.cropStand?.yieldPotentialPerAcre ?? 50)
          : zoneStands.reduce((sum, zone) => sum + (zone.cropStand?.yieldPotentialPerAcre ?? 0), 0) /
            zoneStands.length;
      const force = (stand: NonNullable<typeof field.cropStand>) => ({
        ...stand,
        stage: 'flowering' as const,
        gddAccrued: 800,
        dailyQuality: 1,
        cumulativeQuality: 1,
        qualityAccumulator: null,
      });
      if (keepZones) {
        return {
          ...field,
          soil: { ...field.soil, waterMm: 90 },
          zoneSoils: Object.fromEntries(
            Object.entries(field.zoneSoils ?? {}).map(([id, soil]) => [
              id,
              { ...soil, waterMm: 90 },
            ]),
          ),
          zones: zoneStands.map((zone) =>
            zone.cropStand === undefined
              ? zone
              : { ...zone, cropStand: force(zone.cropStand) },
          ),
        };
      }
      const sourceStand = zoneStands[0]?.cropStand ?? field.cropStand;
      const stand = sourceStand === undefined
        ? undefined
        : { ...force(sourceStand), yieldPotentialPerAcre: avgPotential };
      const { zones: _zones, zoneSoils: _zoneSoils, ...rest } = field as typeof field & {
        zones?: unknown;
        zoneSoils?: unknown;
      };
      return {
        ...rest,
        soil: { ...field.soil, waterMm: 90 },
        ...(stand === undefined ? {} : { cropStand: stand }),
      };
    }),
  };
}

function withDroughtEvent(state: FarmState): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: 'EV-PROBE-DROUGHT-HIGH',
        eventId: 'drought',
        name: 'Drought',
        yearIndex: 0,
        day: WINDOW_DAY,
        phase: 'morning',
        startTick: (WINDOW_DAY - 1) * 4,
        expiresAtTick: (WINDOW_DAY - 1) * 4 + DROUGHT_LENGTH_PHASES,
        severity: 'high' as const,
        affectedSystems: ['agronomy', 'livestock'],
      },
    ],
  };
}

function runWindow(base: FarmState, phasesToRun: number) {
  let run = { ...plantedRun, state: base };
  const started = Date.now();
  for (let i = 0; i < phasesToRun; i += 1) run = endPhase(run);
  return { state: run.state, ms: Date.now() - started };
}

function summarize(state: FarmState, label: string) {
  const field = state.fields[0]!;
  const stands = (field.zones ?? [])
    .map((zone) => zone.cropStand)
    .filter((stand): stand is NonNullable<typeof stand> => stand !== undefined);
  const effective =
    stands.length > 0
      ? stands
      : field.cropStand === undefined
        ? []
        : [field.cropStand];
  const avgQuality =
    effective.length === 0
      ? 0
      : effective.reduce((sum, stand) => sum + stand.cumulativeQuality, 0) /
        effective.length;
  const avgPotential =
    effective.length === 0
      ? 0
      : effective.reduce((sum, stand) => sum + stand.yieldPotentialPerAcre, 0) /
        effective.length;
  const yieldBuPerAcre =
    effective.length === 0
      ? 0
      : harvestedYield(biologicalYield(avgPotential, avgQuality), 1, 1);
  const revenueCents = Math.round(yieldBuPerAcre * field.acres * cornPriceCentsPerBu);
  return {
    label,
    mode: stands.length > 0 ? 'zoned' : 'whole-field',
    stands: effective.length,
    avgQuality: Math.round(avgQuality * 100000) / 100000,
    avgPotentialBuPerAcre: Math.round(avgPotential * 1000) / 1000,
    yieldBuPerAcre: Math.round(yieldBuPerAcre * 1000) / 1000,
    totalBushels: Math.round(yieldBuPerAcre * field.acres * 100) / 100,
    revenueCents,
    soilWaterMm: Math.round(field.soil.waterMm * 100) / 100,
    day: state.clock.day,
    phase: state.clock.phase,
  };
}

// ---------------------------------------------------------------- whole-field counterfactual
const wholeFieldPlainBase = forceFlowering(plantedRun.state, false);
const wholeFieldPlain = runWindow(wholeFieldPlainBase, WINDOW_PHASES);
const wholeFieldDrought = runWindow(withDroughtEvent(wholeFieldPlainBase), WINDOW_PHASES);
const wholePlainSummary = summarize(wholeFieldPlain.state, 'whole-field no drought');
const wholeDroughtSummary = summarize(wholeFieldDrought.state, 'whole-field drought');
out.wholeField = {
  phasesRun: WINDOW_PHASES,
  plain: wholePlainSummary,
  drought: wholeDroughtSummary,
  qualityDelta:
    Math.round(
      (wholeDroughtSummary.avgQuality - wholePlainSummary.avgQuality) * 100000,
    ) / 100000,
  yieldDeltaBuPerAcre:
    Math.round(
      (wholeDroughtSummary.yieldBuPerAcre - wholePlainSummary.yieldBuPerAcre) * 1000,
    ) / 1000,
  cashPenaltyCents:
    wholeDroughtSummary.revenueCents - wholePlainSummary.revenueCents,
  elapsedMs: { plain: wholeFieldPlain.ms, drought: wholeFieldDrought.ms },
};

// ---------------------------------------------------------------- default zoned counterfactual
const zonedPlainBase = forceFlowering(plantedRun.state, true);
const zonedPlain = runWindow(zonedPlainBase, 8);
const zonedDrought = runWindow(withDroughtEvent(zonedPlainBase), 8);
out.zoned = {
  phasesRun: 8,
  plain: summarize(zonedPlain.state, 'zoned no drought'),
  drought: summarize(zonedDrought.state, 'zoned drought'),
  qualityDelta:
    Math.round(
      (summarize(zonedDrought.state, 'd').avgQuality -
        summarize(zonedPlain.state, 'd').avgQuality) *
        100000,
    ) / 100000,
  note:
    'Zoned stands are the shipped default (SPATIAL_DEFAULTS.zonesEnabled). The zoned quality channel omits the ET-deficit factor, so drought lowers soil water but not stand quality.',
};

// ---------------------------------------------------------------- valid right refused under drought
{
  const droughtState = withDroughtEvent(forceFlowering(plantedRun.state, true));
  const droughtSession = createSession({ ...plantedRun, state: droughtState });
  const refused = await invokeTool(droughtSession, 'irrigate_field', {
    fieldId: FIELD_ID,
    mm: 1,
  });
  const plainSession = createSession({ ...plantedRun, state: forceFlowering(plantedRun.state, true) });
  const allowed = await invokeTool(plainSession, 'irrigate_field', {
    fieldId: FIELD_ID,
    mm: 1,
  });
  out.refusedPass = {
    droughtCode: refused.code,
    droughtRemainingCapacityMm: (refused.data as Record<string, unknown>)[
      'remainingCapacityMm'
    ],
    droughtEnablingTool: (refused.data as Record<string, unknown>)['enablingTool'],
    noDroughtCode: allowed.code,
    noDroughtOrderStatus: (allowed.data as Record<string, unknown>)['status'],
  };
}

out.cornPriceCentsPerBu = cornPriceCentsPerBu;
console.log(JSON.stringify(out, null, 2));
