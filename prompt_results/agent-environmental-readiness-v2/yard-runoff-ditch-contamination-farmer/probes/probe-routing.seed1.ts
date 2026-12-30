/**
 * Fixed-seed engine probe (seed 1), stage 2 (routing):
 * does `yardRunoffRouting` derive a conveyance share from rain and containment
 * state, or is it driven by caller booleans that no live path supplies?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer/probes/probe-routing.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { dailyWeather } from '../../../../src/farmbench/engine/weather.ts';
import {
  drainageNightEffects,
  yardRunoffRouting,
} from '../../../../src/farmbench/engine/tile-drainage.ts';
import { runNightAutomations } from '../../../../src/farmbench/engine/automation.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

out.helperMatrix = {
  toward_false_contained_false: yardRunoffRouting({
    yardRunoffTowardDitch: false,
    contained: false,
    rainMm: 30,
  }),
  toward_true_contained_true: yardRunoffRouting({
    yardRunoffTowardDitch: true,
    contained: true,
    rainMm: 30,
  }),
  toward_true_contained_false_dry: yardRunoffRouting({
    yardRunoffTowardDitch: true,
    contained: false,
    rainMm: 0,
  }),
  toward_true_contained_false_wet: yardRunoffRouting({
    yardRunoffTowardDitch: true,
    contained: false,
    rainMm: 30,
  }),
  toward_true_contained_false_wet_nutrient: yardRunoffRouting({
    yardRunoffTowardDitch: true,
    contained: false,
    rainMm: 30,
    runoffNutrientLossKgHa: 100,
  }),
};

const wetDay = 151;
out.wetDayRainMm = dailyWeather(seed, wetDay).precipMm;

const run = await createRun({ seed });
let session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';
out.fieldId = fieldId;
const install = await invokeTool(session, 'install_tile', { fieldId });
out.install = { code: install.code };
const field = session.run.state.fields[0] as any;
out.persistedDrainage = {
  tileInstalled: field.drainage?.tileInstalled,
  waterwayFraction: field.drainage?.waterwayFraction,
  wetSpotFraction: field.drainage?.wetSpotFraction,
};

const nightClock = {
  yearIndex: 0,
  day: wetDay,
  phase: 'night' as const,
  ticks: (wetDay - 1) * 4 + 3,
  hour: 21,
};
const wetState = { ...session.run.state, clock: nightClock };

out.drainageNightEffectsDefault = drainageNightEffects(field.drainage, {
  waterMm: field.soil.waterMm,
  fieldCapacityMm: field.soil.fieldCapacityMm,
  runoffMm: out.wetDayRainMm as number,
  infiltrationMmPerDay: field.drainage?.tile?.drainageCoefficientMmPerDay ?? 0,
  rainMm: out.wetDayRainMm as number,
  yardRunoffTowardDitch: false,
  contained: true,
  years: 0,
}).yardRunoff;

const defaultNight = runNightAutomations(wetState, nightClock, seed);
out.liveDefaultRoutedNoticeCount = defaultNight.state.notices.filter(
  (n) => n.code === 'YARD_RUNOFF_TO_DITCH',
).length;

const enabledNight = runNightAutomations(wetState, nightClock, seed, {
  yardRunoffTowardDitch: true,
  contained: false,
  useRunoffAuthority: true,
});
out.enabledRoutedNotices = enabledNight.state.notices
  .filter((n) => n.code === 'YARD_RUNOFF_TO_DITCH')
  .map((n) => ({ code: n.code, message: n.message, enablingTool: (n as any).enablingTool ?? null }));

out.containmentStateDerived = Object.keys(wetState as any).some((key) =>
  /contain|yard|ditch/i.test(key),
);
out.helperSignatureCallerFlags = [
  'yardRunoffTowardDitch',
  'contained',
  'runoffNutrientLossKgHa',
];
out.liveCallerArgs = {
  schedulerCall: 'src/farmbench/engine/scheduler/index.ts:2326 — runNightAutomations(state, completedClock, seed)',
  defaultsInAdvanceDrainageNight:
    'yardRunoffTowardDitch: containment?.yardRunoffTowardDitch ?? false; contained: containment?.contained ?? true',
};

console.log(JSON.stringify(out, null, 2));
