/**
 * Fixed-seed engine probe (seed 3, wet year), stage 5 (profit):
 * does a 365-day wet year show a real standing or compliance cost for an
 * uncontained yard versus a contained yard counterfactual?
 *
 * Seed 3 is used because seed 1 is an average year (876 mm) while seed 3 is a
 * wet year (1,132 mm, 117 mm peak storm on day 111); both arms use the same
 * seed and calendar.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer/probes/probe-profit.seed3.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { runNightAutomations } from '../../../../src/farmbench/engine/automation.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { dailyWeather } from '../../../../src/farmbench/engine/weather.ts';

const seed = '3';
const out: Record<string, unknown> = { seed };

let totalRainMm = 0;
let peakRainMm = 0;
let peakDay = 0;
let wetDays = 0;
for (let day = 1; day <= 365; day += 1) {
  const precip = dailyWeather(seed, day).precipMm;
  totalRainMm += precip;
  if (precip > 0.25) wetDays += 1;
  if (precip > peakRainMm) {
    peakRainMm = precip;
    peakDay = day;
  }
}
out.weather = { totalRainMm, wetDays, peakRainMm, peakDay };

const run = await createRun({ seed });
let session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';
await invokeTool(session, 'install_tile', { fieldId });
const base = session.run.state;
const installNav = computeNav(base).total;

function nightClock(day: number) {
  return {
    yearIndex: 0,
    day,
    phase: 'night' as const,
    ticks: (day - 1) * 4 + 3,
    hour: 21,
  };
}

function walk(contained: boolean) {
  let state = base;
  let routedNotices = 0;
  let firstRoutedDay: number | null = null;
  for (let day = 1; day <= 365; day += 1) {
    const clock = nightClock(day);
    const arm = contained
      ? undefined
      : { yardRunoffTowardDitch: true, contained: false, useRunoffAuthority: true };
    const result = runNightAutomations(
      { ...state, clock },
      clock,
      seed,
      arm,
    );
    state = result.state;
    const notices = result.state.notices.filter(
      (n) => n.code === 'YARD_RUNOFF_TO_DITCH',
    );
    routedNotices = notices.length;
    if (firstRoutedDay === null && notices.length > 0) {
      const dayNotice = notices.find((n) => n.day === day);
      if (dayNotice !== undefined) firstRoutedDay = day;
    }
  }
  return {
    navCents: computeNav(state).total,
    routedNotices,
    firstRoutedDay,
    stand: (state.neighbours ?? []).map((n) => n.standing),
    ledgerEntries: state.ledger?.length ?? 0,
    violations: state.extendedSystems?.compliance?.violations?.length ?? 0,
    spills: state.extendedSystems?.waste?.spills?.length ?? 0,
    notices: state.notices.length,
  };
}

const contained = walk(true);
const uncontained = walk(false);
out.containedArm = contained;
out.uncontainedArm = uncontained;
out.navDeltaCents = uncontained.navCents - contained.navCents;
out.standingDelta = uncontained.stand.map(
  (value, index) => value - (contained.stand[index] ?? value),
);
out.complianceDelta =
  uncontained.violations - contained.violations;
out.installNavCents = installNav;
out.publicDispatcherCanSelectUncontained = false;

console.log(JSON.stringify(out, null, 2));
