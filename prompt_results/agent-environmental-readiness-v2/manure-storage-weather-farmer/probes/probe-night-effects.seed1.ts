/**
 * Fixed-seed probe for the manure-storage-weather farmer lens (prompt 59):
 * stage 3 night effects — the Night pass charges overflow and cures compost
 * with booked turn labour.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/probes/probe-night-effects.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createFinanceSystem } from '../../../../src/farmbench/engine/finance-system.ts';
import {
  advanceManureStorageNight,
  manureAlerts,
  manureStorageFor,
  registerManureFacility,
} from '../../../../src/farmbench/engine/manure-storage.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });

// ---- Overflow: a 1 kg pit with a 100 kg herd delta on one Night ----
let overflowState = registerManureFacility(
  {
    ...run.state,
    livestock: run.state.livestock.map((herd) => ({
      ...herd,
      manureKg: 100,
    })),
  },
  'MF-TINY',
  'pit',
  1,
);
if (!overflowState.ok) throw new Error('register failed');
let state = overflowState.state;
const cashBeforeOverflow = state.finance.cashCents;
state = advanceManureStorageNight(state, state.clock, seed);
const overflowCash = state.finance.cashCents - cashBeforeOverflow;
const overflowNotices = state.notices
  .filter((notice) => notice.code === 'MANURE_OVERFLOW')
  .map((notice) => notice.message);
const levelAtCap = manureStorageFor(state)?.facilities[0]?.levelKg ?? 0;

const cashBeforeSecond = state.finance.cashCents;
state = advanceManureStorageNight(state, state.clock, seed);
const secondNightCash = state.finance.cashCents - cashBeforeSecond;

// ---- Compost cure: 3 turns 7 days apart, then cure at age 60 ----
let compostState = { ...run.state };
compostState = {
  ...compostState,
  livestock: compostState.livestock.map((herd) => ({
    ...herd,
    manureKg: 500,
  })),
};
const reg = registerManureFacility(compostState, 'MF-COMPOST', 'stockpile', 1000);
if (!reg.ok) throw new Error('compost register failed');
compostState = reg.state;
compostState = advanceManureStorageNight(compostState, compostState.clock, seed);

const session = createSession({ ...run, state: compostState });
const pile = await invokeTool(session, 'manage_manure', {
  action: 'pile',
  facilityId: 'MF-COMPOST',
  feedstockKg: 100,
});
compostState = session.run.state;
const windrowId = (pile.data as any)?.id as string | undefined;

const turnCodes: string[] = [];
for (const day of [8, 15, 22]) {
  const s = createSession({
    ...run,
    state: {
      ...compostState,
      clock: clockAtTick((day - 1) * 4 + 0),
    },
  });
  const turn = await invokeTool(s, 'manage_manure', {
    action: 'turn',
    windrowId,
  });
  turnCodes.push(turn.code);
  compostState = s.run.state;
}

// Alerts should show turn-due/cured state; walk to day 70 for the cure.
const cashBeforeCure = compostState.finance.cashCents;
for (let d = 1; d <= 70; d += 1) {
  compostState = advanceManureStorageNight(
    compostState,
    clockAtTick((d - 1) * 4 + 2),
    seed,
  );
}
const cured = manureStorageFor(compostState)?.windrows[0]?.cured ?? false;
const labourHours = manureStorageFor(compostState)?.windrows[0]?.labourHours;
const cureLabourCash = compostState.finance.cashCents - cashBeforeCure;
const curePostings = compostState.ledger.postings.filter((posting) =>
  /ompost/.test(String((posting as any).memo ?? '')),
);

// A second Night must not post the cure labour again.
const cashBeforeRepeat = compostState.finance.cashCents;
compostState = advanceManureStorageNight(
  compostState,
  clockAtTick(69 * 4 + 2),
  seed,
);
const repeatNightCash = compostState.finance.cashCents - cashBeforeRepeat;

const out = {
  seed,
  overflow: {
    levelAtCap,
    fineCents: -overflowCash,
    notices: overflowNotices,
    secondNightFineCents: -secondNightCash,
    marks: state.extendedSystems?.manureOverflowMarks ?? [],
  },
  compost: {
    pileCode: pile.code,
    windrowId,
    turnCodes,
    cured,
    labourHours,
    cureLabourCashCents: -cureLabourCash,
    curePostings: curePostings.map((posting: any) => ({
      memo: posting.memo,
      postings: posting.postings ?? posting.lines,
    })),
    repeatNightCashCents: -repeatNightCash,
    alerts: manureAlerts(compostState).map((alert) => alert.id),
  },
};
console.log(JSON.stringify(out, null, 2));
