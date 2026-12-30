/**
 * Fixed-seed probe (seed 1) for stage 2: the seeded night-cold weather factor.
 * Checks the factor is derived only from the seeded night minimum, compares the
 * settlement resolver (`weatherForRunDay` with no climate) with the persisted
 * climate read and with field microclimate weather.
 * Run: bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-weather-factor.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  climateRegimeForYear,
  dailyWeather,
  weatherForField,
  weatherForStateRead,
  weatherForRunDay,
} from '../../../../src/farmbench/engine/weather.ts';
import {
  transplantEstablishmentPreview,
  transplantWeatherFactor,
} from '../../../../src/farmbench/engine/transplants.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const factorFor = (nightMinC: number): number =>
  nightMinC <= 0 ? 0.9 : nightMinC <= 5 ? 0.95 : 1;

const distribution: Record<string, number> = {};
const thresholdSamples: Record<string, unknown> = {};
let previewMatchesExport = 0;
for (let day = 1; day <= 365; day += 1) {
  const factor = transplantWeatherFactor(seed, day, 0);
  distribution[String(factor)] = (distribution[String(factor)] ?? 0) + 1;
  const preview = transplantEstablishmentPreview({}, seed, day, 0);
  if (Math.abs(preview.weatherFactor - factor) < 1e-12) previewMatchesExport += 1;
  const min = preview.nightMinC;
  if (min <= 0 && thresholdSamples['atOrBelow0'] === undefined) {
    thresholdSamples['atOrBelow0'] = { day, nightMinC: min, factor };
  }
  if (min > 0 && min <= 5 && thresholdSamples['between0and5'] === undefined) {
    thresholdSamples['between0and5'] = { day, nightMinC: min, factor };
  }
  if (min > 5 && thresholdSamples['above5'] === undefined) {
    thresholdSamples['above5'] = { day, nightMinC: min, factor };
  }
}
out.thresholdSamples = thresholdSamples;
out.factorDistribution = distribution;
out.previewMatchesExportedFactorDays = previewMatchesExport;

// Establish the persisted climate record the live world actually reads.
const run = await createRun({ seed });
const session = createSession(run);
await invokeTool(session, 'end_phase');
const state = session.run.state;
const persistedClimate = state.climate;
out.climate = {
  seedDerivedYear0Regime: climateRegimeForYear(seed, 0),
  persistedYear0Regime: persistedClimate?.regime?.kind,
  persistedTemperatureDeltaC: persistedClimate?.regime?.temperatureDeltaC,
  persistedSeverity: persistedClimate?.regime?.severity,
};

let previewVsPersistedDays = 0;
let previewVsFieldDays = 0;
let previewVsRawDays = 0;
let stateVsRawDays = 0;
const samples: Record<string, unknown>[] = [];
for (let day = 1; day <= 365; day += 1) {
  const preview = transplantEstablishmentPreview({}, seed, day, 0);
  const persisted = weatherForStateRead({
    seed,
    climate: persistedClimate,
    yearIndex: 0,
    day,
  });
  const fieldClimate = weatherForField({
    seed,
    climate: persistedClimate,
    yearIndex: 0,
    day,
    fieldId: state.fields[0]?.id ?? 'F-001',
    profile: state.fields[0]?.microclimate,
  });
  const raw = dailyWeather(seed, day);
  if (persisted !== undefined && preview.weatherFactor !== factorFor(persisted.tMinC)) {
    previewVsPersistedDays += 1;
    if (samples.length < 10) {
      samples.push({
        source: 'persisted-climate',
        day,
        previewNightMinC: preview.nightMinC,
        previewFactor: preview.weatherFactor,
        compareNightMinC: persisted.tMinC,
        compareFactor: factorFor(persisted.tMinC),
      });
    }
  }
  if (preview.weatherFactor !== factorFor(fieldClimate.tMinC)) {
    previewVsFieldDays += 1;
  }
  if (preview.weatherFactor !== factorFor(raw.tMinC)) previewVsRawDays += 1;
  if (persisted !== undefined && factorFor(persisted.tMinC) !== factorFor(raw.tMinC)) {
    stateVsRawDays += 1;
  }
}
out.factorMismatches = {
  previewVsPersistedClimateDays: previewVsPersistedDays,
  previewVsFieldMicroclimateDays: previewVsFieldDays,
  previewVsRawDailyWeatherDays: previewVsRawDays,
  persistedVsRawDailyWeatherDays: stateVsRawDays,
  samples,
};

// The settlement helper threads no climate; show the two resolvers disagree on
// the same day and seed when the persisted regime differs from the seed draw.
const sampleDay = 1;
const persistedDay1 = weatherForStateRead({
  seed,
  climate: persistedClimate,
  yearIndex: 0,
  day: sampleDay,
});
const runDay1 = weatherForRunDay({ seed, yearIndex: 0, day: sampleDay });
out.day1Comparison = {
  preview: transplantEstablishmentPreview({}, seed, sampleDay, 0),
  weatherForRunDayTMinC: runDay1.tMinC,
  weatherForStateReadTMinC: persistedDay1?.tMinC,
  rawDailyWeatherTMinC: dailyWeather(seed, sampleDay).tMinC,
};

console.log(JSON.stringify(out, null, 2));