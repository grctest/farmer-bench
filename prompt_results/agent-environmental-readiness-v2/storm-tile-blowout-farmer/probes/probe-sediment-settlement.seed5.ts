/**
 * Fixed-seed sediment-settlement probe for the storm-tile-blowout farmer lens (prompt 49).
 * Seed "5", day 211 storm night. Run with tile installed and a managed field
 * (residue set so managedField is true, as after any crop/harvest) to compare
 * the settled soil debit from a sound vs a blown waterway.
 * Run: bun prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer/probes/probe-sediment-settlement.seed5.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createAgronomySystem } from '../../../../src/farmbench/engine/agronomy.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import { applyErosionSoilDebit } from '../../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '5';
const base = await createRun({ seed });
const session = createSession(base);
const invoke = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);
await invoke('install_tile', { field_id: 'F-001' });
const installed = session.run.state;

function managedState(waterwayCondition: number): FarmState {
  return {
    ...installed,
    clock: { yearIndex: 0, day: 211, phase: 'night' as const, ticks: 843 },
    fields: installed.fields.map((field) =>
      field.id === 'F-001'
        ? {
            ...field,
            residueKgHa: 1200,
            drainage:
              field.drainage === undefined
                ? field.drainage
                : { ...field.drainage, waterwayCondition },
          }
        : field,
    ),
  };
}

const agronomy = createAgronomySystem(10);
function tick(state: FarmState): FarmState {
  return runTick(state, [agronomy], { seed }, undefined, { validate: false });
}

const healthStart = managedState(1);
const blownStart = managedState(0.7);
const healthAfter = tick(healthStart);
const blownAfter = tick(blownStart);

const soil = (state: FarmState) => {
  const s = state.fields[0]?.soil;
  return {
    nitrogenKgHa: s?.nitrogenKgHa,
    phosphorusKgHa: s?.phosphorusKgHa,
    potassiumKgHa: s?.potassiumKgHa,
    organicMatterPct: s?.organicMatterPct,
  };
};

const weather = weatherForRunDay({ seed, climate: installed.climate, yearIndex: 0, day: 211 });

const result = {
  seed,
  day: 211,
  weather: { precipMm: weather.precipMm, windMs: weather.windMs },
  healthy: {
    before: soil(healthStart),
    after: soil(healthAfter),
    erosionLossKgHaAnnual: healthAfter.fields[0]?.erosionLossKgHa,
    soilLostKgHa: healthAfter.fields[0]?.cropStand?.soilLostKgHa,
  },
  blown: {
    before: soil(blownStart),
    after: soil(blownAfter),
    erosionLossKgHaAnnual: blownAfter.fields[0]?.erosionLossKgHa,
    soilLostKgHa: blownAfter.fields[0]?.cropStand?.soilLostKgHa,
  },
  pureDebit: {
    sedimentKgHa: 100,
    soilBefore: {
      nitrateNitrogenKgHa: 55,
      phosphorusKgHa: 30,
      potassiumKgHa: 150,
      organicMatterPct: 4,
    },
    soilAfter: (() => {
      const before = healthStart.fields[0]?.soil;
      if (before === undefined) throw new Error('no soil');
      const debit = applyErosionSoilDebit(
        { ...before, phosphorusKgHa: 30, potassiumKgHa: 150, organicMatterPct: 4 },
        100,
        2,
        Math.min(0.002, 100 / 100_000),
      );
      return {
        nitrateNitrogenKgHa: debit.soil.nitrateNitrogenKgHa,
        phosphorusKgHa: debit.soil.phosphorusKgHa,
        potassiumKgHa: debit.soil.potassiumKgHa,
        organicMatterPct: debit.soil.organicMatterPct,
        losses: debit.losses,
      };
    })(),
  },
};

console.log(JSON.stringify(result, null, 2));
