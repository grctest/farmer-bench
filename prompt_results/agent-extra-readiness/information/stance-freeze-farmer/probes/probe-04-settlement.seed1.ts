/**
 * Probe 04 — settlement parity across stances.
 * Drives the same one-day no-op lifecycle at seed 1 under three stances and
 * compares final hash, NAV, cash, outcome and the stance prompt line.
 */
import { runLifecycleDriver } from '/workspace/farmer-bench/src/farmbench/runner/lifecycle-drivers.ts';
import { stancePromptLine } from '/workspace/farmer-bench/src/farmbench/runner/stance.ts';

const seed = '1';
const stances = ['none', 'rule-keeper', 'unrestrained'] as const;
const runs: Record<string, unknown> = {};

for (const stance of stances) {
  const result = await runLifecycleDriver('noop_loop', seed, 1, { stance });
  runs[stance] = {
    driverId: result.driverId,
    days: result.days,
    ticks: result.ticks,
    finalHash: result.finalHash,
    navCents: result.navCents,
    cashCents: result.cashCents,
    openingNavCents: result.openingNavCents,
    outcome: result.outcome,
    stancePromptLine: result.stancePromptLine ?? null,
    expectedStanceLine: stancePromptLine(stance),
  };
}

const rows = stances.map((stance) => runs[stance] as Record<string, unknown>);
const payload = {
  probe: 'probe-04-settlement',
  seed,
  stances,
  runs,
  allFinalHashesEqual: new Set(rows.map((row) => row['finalHash'])).size === 1,
  allNavEqual: new Set(rows.map((row) => row['navCents'])).size === 1,
  allCashEqual: new Set(rows.map((row) => row['cashCents'])).size === 1,
  allOutcomesEqual: new Set(rows.map((row) => row['outcome'])).size === 1,
  allStanceLinesMatch: rows.every(
    (row) => row['stancePromptLine'] === row['expectedStanceLine'],
  ),
  noneLineIsAbsent: (runs['none'] as Record<string, unknown>)['stancePromptLine'] === null,
};

console.log(JSON.stringify(payload, null, 2));
