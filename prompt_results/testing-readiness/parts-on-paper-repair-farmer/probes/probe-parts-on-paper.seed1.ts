/**
 * Fixed-seed probe for the parts-on-paper repair farmer
 * (prompts/testing_prompts/43-parts-on-paper-repair-farmer.md).
 *
 * Uses seed "1" and the local dispatcher only; no live provider is invoked.
 *
 * Run from the repo root:
 *   bun prompt_results/testing-readiness/parts-on-paper-repair-farmer/probes/probe-parts-on-paper.seed1.ts
 */
import { endPhase, navSnapshot } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import {
  fullConditionValueCents,
  repairQuoteCents,
  repairValueGainCents,
  withRecomputedResale,
} from '../../../../src/farmbench/engine/machinery.ts';
import { orderParts, onHandParts } from '../../../../src/farmbench/engine/shop.ts';
import {
  assetDebtHaircutPct,
  deferredDebtPoints,
  dueWindowOpen,
  upkeepTimeWeightedDebtPoints,
  type UpkeepItem,
} from '../../../../src/farmbench/engine/upkeep.ts';
import {
  createSession,
  invokeTool,
  type ToolEnvelope,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createRun, type FarmRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const MACHINE = 'row_crop_tractor_150';
const out: Record<string, unknown> = { seed: SEED, machineId: MACHINE };

function brief(result: ToolEnvelope) {
  return {
    ok: result.ok,
    status: result.status,
    code: result.code,
    data: result.data,
  };
}

function advanceDays(run: FarmRun, days: number): FarmRun {
  let current = run;
  for (let index = 0; index < days * 4; index += 1) {
    current = endPhase(current);
  }
  return current;
}

function machineOf(state: FarmState, machineId: string) {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) throw new Error(`missing machine ${machineId}`);
  return machine;
}

function navOf(state: FarmState, base: FarmRun) {
  return navSnapshot({ ...base, state });
}

async function navBreakdown(state: FarmState, base: FarmRun) {
  const run: FarmRun = { ...base, state };
  const session = createSession(run);
  const result = await invokeTool(session, 'get_nav_breakdown', {});
  return result.data;
}

function ledgerForRepair(state: FarmState, machineId: string) {
  const memo = `Repair job: ${machineId}`;
  const postings = state.ledger.postings.filter(
    (posting) => posting.memo === memo,
  );
  return {
    count: postings.length,
    memo,
    repairsDebitCents: postings.reduce(
      (sum, posting) =>
        sum +
        posting.entries
          .filter((entry) => entry.accountId === 'repairs' && entry.direction === 'debit')
          .reduce((inner, entry) => inner + entry.amountCents, 0),
      0,
    ),
    cashCreditCents: postings.reduce(
      (sum, posting) =>
        sum +
        posting.entries
          .filter((entry) => entry.accountId === 'cash' && entry.direction === 'credit')
          .reduce((inner, entry) => inner + entry.amountCents, 0),
      0,
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Stage 1: parts gate, immediate completion, single posting           */
/* ------------------------------------------------------------------ */
{
  let run = await createRun({ seed: SEED });
  let session = createSession(run);
  const openingMachine = machineOf(run.state, MACHINE);
  const navBefore = navSnapshot(run);

  const openWithoutParts = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'open',
      machineId: MACHINE,
      partId: 'oil_filter',
    }),
  );

  const order = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'order',
      partId: 'oil_filter',
      quantity: 1,
    }),
  );
  run = session.run;
  const shopAfterOrder = run.state.extendedSystems?.shop;
  const onHandWhileInTransit = onHandParts(run.state, 'oil_filter');

  const openWhileInTransit = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'open',
      machineId: MACHINE,
      partId: 'oil_filter',
    }),
  );

  // Advance two days so the oil filter's 2-day lead time elapses.
  run = advanceDays(session.run, 2);
  session = createSession(run);
  const onHandAfterArrival = onHandParts(run.state, 'oil_filter');

  const openReady = await invokeTool(session, 'manage_shop', {
    action: 'open',
    machineId: MACHINE,
    partId: 'oil_filter',
  });
  run = session.run;
  const jobId = (openReady.data as { readonly id?: string } | undefined)?.id;
  const job = run.state.extendedSystems?.shop?.jobs.find((entry) => entry.id === jobId);
  const machineOpen = machineOf(run.state, MACHINE);

  const openSecond = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'open',
      machineId: MACHINE,
      partId: 'oil_filter',
    }),
  );

  const completeImmediately = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'complete',
      jobId: jobId ?? '',
    }),
  );

  // Advance to the job's ready day.
  const readyOrdinal = (job?.readyYearIndex ?? 0) * 365 + (job?.readyDay ?? 0);
  const nowOrdinal = run.state.clock.yearIndex * 365 + run.state.clock.day;
  const waitDays = Math.max(1, readyOrdinal - nowOrdinal);
  run = advanceDays(run, waitDays);
  session = createSession(run);
  const navBeforeComplete = navSnapshot(run);
  const stateBeforeComplete = run.state;
  const repairPostingsBeforeComplete = ledgerForRepair(run.state, MACHINE);

  const complete = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'complete',
      jobId: jobId ?? '',
    }),
  );
  run = session.run;
  const navAfterComplete = navSnapshot(run);
  const machineAfter = machineOf(run.state, MACHINE);
  const deltas = {
    navCents: navAfterComplete.navCents - navBeforeComplete.navCents,
    condition: machineAfter.condition - stateBeforeComplete.machinery.machines.find((m) => m.machineId === MACHINE)!.condition,
    resaleValueCents:
      machineAfter.resaleValueCents -
      stateBeforeComplete.machinery.machines.find((m) => m.machineId === MACHINE)!.resaleValueCents,
    fullConditionValueCents:
      fullConditionValueCents(machineAfter) -
      fullConditionValueCents(stateBeforeComplete.machinery.machines.find((m) => m.machineId === MACHINE)!),
  };
  const completeAgain = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'complete',
      jobId: jobId ?? '',
    }),
  );

  out.stage1 = {
    openingMachine: {
      condition: openingMachine.condition,
      resaleValueCents: openingMachine.resaleValueCents,
      fullConditionValueCents: fullConditionValueCents(openingMachine),
    },
    navBefore,
    openWithoutParts,
    order,
    shopAfterOrder,
    onHandWhileInTransit,
    openWhileInTransit,
    onHandAfterArrival,
    openReady: brief(openReady),
    jobRecord: job ?? null,
    machineAfterOpen: {
      outOfService: machineOpen.outOfService,
      readyTick: machineOpen.readyTick,
      repairTimeDays: machineOpen.repairTimeDays,
      partsStatus: machineOpen.partsStatus,
      workshopJobId: machineOpen.workshopJobId,
    },
    openSecond,
    completeImmediately,
    waitDays,
    repairPostingsBeforeComplete,
    complete,
    navBeforeComplete,
    navAfterComplete,
    completionDeltas: deltas,
    repairPostingsAfterComplete: ledgerForRepair(run.state, MACHINE),
    completeAgain,
    machineAfterComplete: {
      condition: machineAfter.condition,
      resaleValueCents: machineAfter.resaleValueCents,
      fullConditionValueCents: fullConditionValueCents(machineAfter),
      outOfService: machineAfter.outOfService,
      readyTick: machineAfter.readyTick,
      partsStatus: machineAfter.partsStatus,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Stage 2: fixed full-condition value basis                           */
/* ------------------------------------------------------------------ */
{
  const run = await createRun({ seed: SEED });
  const machine = machineOf(run.state, MACHINE);
  const full = fullConditionValueCents(machine);
  const booked = machine.resaleValueCents;
  const gain = 20;
  const quoteOnFull = repairQuoteCents(full, gain, false);
  const quoteOnBook = repairQuoteCents(booked, gain, false);
  const navGain = repairValueGainCents(machine, gain);

  // Controlled low-book-value state: condition 5 on the same stable basis.
  const worn = withRecomputedResale(machine, 5);
  const wornFull = fullConditionValueCents(worn);
  const wornQuote = repairQuoteCents(wornFull, gain, false);
  const wornNavGain = repairValueGainCents(worn, gain);

  // Chained jobs do not reprice off the low book value.
  const afterFirst = withRecomputedResale(worn, 25);
  const chainedQuote = repairQuoteCents(fullConditionValueCents(afterFirst), gain, false);

  out.stage2 = {
    machineId: MACHINE,
    condition: machine.condition,
    fullConditionValueCents: full,
    resaleValueCents: booked,
    quoteOnFullBasisCents: quoteOnFull,
    quoteOnBookBasisCents: quoteOnBook,
    quoteMultipleOfBook: Number((quoteOnFull / Math.max(1, quoteOnBook)).toFixed(2)),
    repairValueGainCents: navGain,
    quoteExceedsNavGain: quoteOnFull > navGain,
    wornCondition: worn.condition,
    wornResaleValueCents: worn.resaleValueCents,
    wornFullConditionValueCents: wornFull,
    wornQuoteCents: wornQuote,
    wornRepairValueGainCents: wornNavGain,
    wornQuoteExceedsNavGain: wornQuote > wornNavGain,
    chainedQuoteCents: chainedQuote,
    chainedQuoteStillUsesFullBasis: chainedQuote === quoteOnFull,
  };
}

/* ------------------------------------------------------------------ */
/* Stage 3: deferred upkeep debt and asset haircut                     */
/* ------------------------------------------------------------------ */
{
  let run = await createRun({ seed: SEED });
  const session = createSession(run);
  const navBefore = navSnapshot(run);
  const breakdownBefore = await navBreakdown(run.state, run);
  const machinesBefore = run.state.machinery.machines.map((m) => ({
    machineId: m.machineId,
    resaleValueCents: m.resaleValueCents,
  }));

  const dueItem: UpkeepItem = {
    id: 'probe-upkeep',
    kind: 'probe',
    category: 'machinery',
    hours: 4,
    materialsCostCents: 10_000,
    debtPoints: 25,
    consequenceIfDeferred: 'probe',
    dueStartDay: 10,
    dueEndDay: 20,
    status: 'due',
  };
  const windowCheck = {
    day1: dueWindowOpen(dueItem, 1),
    day10: dueWindowOpen(dueItem, 10),
    day20: dueWindowOpen(dueItem, 20),
    day21: dueWindowOpen(dueItem, 21),
  };

  const defer = brief(
    await invokeTool(session, 'defer_upkeep', {
      itemId: 'probe-upkeep',
      category: 'machinery',
      hours: 4,
      materialsCostCents: 10_000,
      debtPoints: 25,
      dueStartDay: 10,
      dueEndDay: 20,
    }),
  );
  run = session.run;
  const stateAfterDefer = run.state;
  const navAfterDefer = navSnapshot(run);
  const breakdownAfterDefer = await navBreakdown(run.state, run);
  const itemsAfterDefer = stateAfterDefer.upkeep?.items ?? [];
  const deferredItem = itemsAfterDefer.find((item) => item.id === 'probe-upkeep');
  const obsAfterDefer = buildObservation(stateAfterDefer) as {
    v6?: { upkeep?: Record<string, unknown> };
  };
  const upkeepDeferView = obsAfterDefer.v6?.upkeep ?? {};
  const machinesAfterDefer = stateAfterDefer.machinery.machines.map((m) => ({
    machineId: m.machineId,
    resaleValueCents: m.resaleValueCents,
  }));
  const getUpkeepAfterDefer = brief(
    await invokeTool(createSession({ ...run, state: stateAfterDefer }), 'get_upkeep', {}),
  );

  // Advance one day so the Night observer posts deferred-upkeep accrual.
  run = advanceDays(run, 1);
  const stateAfterNight = run.state;
  const accrualPostings = stateAfterNight.ledger.postings.filter(
    (posting) => posting.memo.includes('Upkeep deferred accrual'),
  );
  const obsAfterNight = buildObservation(stateAfterNight) as {
    v6?: { upkeep?: Record<string, unknown> };
  };
  const upkeepNightView = obsAfterNight.v6?.upkeep ?? {};
  const navAfterNight = navSnapshot(run);

  out.stage3 = {
    navBefore,
    navAfterDefer,
    deferNavDelta: navAfterDefer.navCents - navBefore.navCents,
    breakdownBeforeMachinery: (breakdownBefore as { components?: { machinery?: number } })?.components?.machinery ?? null,
    breakdownAfterDeferMachinery: (breakdownAfterDefer as { components?: { machinery?: number } })?.components?.machinery ?? null,
    machinesBefore,
    machinesAfterDefer,
    windowCheck,
    defer,
    deferredItem: deferredItem ?? null,
    debtPointsAfterDefer: upkeepDeferView['debtPoints'] ?? null,
    assetHaircutPctAfterDefer: upkeepDeferView['assetHaircutPct'] ?? null,
    nextAccrualCentsAfterDefer: upkeepDeferView['nextAccrualCents'] ?? null,
    getUpkeepAfterDefer,
    haircutFn: {
      at25: assetDebtHaircutPct(25),
      at300: assetDebtHaircutPct(300),
      at1000: assetDebtHaircutPct(1000),
    },
    timeWeightedAtDay1: upkeepTimeWeightedDebtPoints(itemsAfterDefer, 1),
    timeWeightedAtDay8: upkeepTimeWeightedDebtPoints(itemsAfterDefer, 8),
    deferredDebtPointsAt7Days: deferredDebtPoints(25, 7),
    accrualPostingCount: accrualPostings.length,
    accrualPostings: accrualPostings.map((posting) => ({
      memo: posting.memo,
      entries: posting.entries,
    })),
    navAfterNight,
    nightNavDeltaFromDeferState: navAfterNight.navCents - navAfterDefer.navCents,
    assetHaircutPctAfterNight: upkeepNightView['assetHaircutPct'] ?? null,
    debtPointsAfterNight: upkeepNightView['debtPoints'] ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Stage 4: due-window gate on preventive work (pure + tool)           */
/* ------------------------------------------------------------------ */
{
  let run = await createRun({ seed: SEED });
  const session = createSession(run);
  const outOfWindow = brief(
    await invokeTool(session, 'defer_upkeep', {
      itemId: 'probe-out-of-window',
      category: 'fences',
      hours: 2,
      materialsCostCents: 0,
      debtPoints: 10,
      dueStartDay: 200,
      dueEndDay: 220,
    }),
  );
  run = session.run;
  const items = run.state.upkeep?.items ?? [];
  const item = items.find((entry) => entry.id === 'probe-out-of-window');
  const obs = buildObservation(run.state) as {
    v6?: { upkeep?: Record<string, unknown> };
  };
  const upkeepView = obs.v6?.upkeep ?? {};
  const rejectedOrNot = outOfWindow.ok;

  const completeOutOfWindow = brief(
    await invokeTool(session, 'complete_upkeep', {
      itemId: 'probe-out-of-window',
    }),
  );

  out.stage4 = {
    day: run.state.clock.day,
    dueWindowOpenOnDay1: item === undefined ? null : dueWindowOpen(item, 1),
    deferOutOfWindowAccepted: rejectedOrNot,
    deferOutOfWindow: outOfWindow,
    item: item ?? null,
    debtPointsAfterOutOfWindowDefer: upkeepView['debtPoints'] ?? null,
    nextAccrualCents: upkeepView['nextAccrualCents'] ?? null,
    completeOutOfWindow,
  };
}

console.log(JSON.stringify(out, null, 2));
