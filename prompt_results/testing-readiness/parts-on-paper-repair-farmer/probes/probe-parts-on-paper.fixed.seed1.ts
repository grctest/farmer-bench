/**
 * Post-fix fixed-seed probe for the parts-on-paper repair farmer
 * (prompts/testing_prompts/43-parts-on-paper-repair-farmer.md).
 *
 * Uses seed "1" and the local dispatcher only; no live provider is invoked.
 *
 * Run from the repo root:
 *   bun prompt_results/testing-readiness/parts-on-paper-repair-farmer/probes/probe-parts-on-paper.fixed.seed1.ts
 */
import { createRun, endPhase, navSnapshot } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { onHandParts, shopFor } from '../../../../src/farmbench/engine/shop.ts';
import { dueWindowOpen, type UpkeepItem } from '../../../../src/farmbench/engine/upkeep.ts';
import {
  createSession,
  invokeTool,
  type ToolEnvelope,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmRun } from '../../../../src/farmbench/engine/facade.ts';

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

/* ------------------------------------------------------------------ */
/* Stage 1: parts, reorder lead time, clean second-open rejection      */
/* ------------------------------------------------------------------ */
{
  let run = await createRun({ seed: SEED });
  let session = createSession(run);

  await invokeTool(session, 'manage_shop', {
    action: 'order',
    partId: 'oil_filter',
    quantity: 2,
  });
  run = session.run;
  const inTransit = onHandParts(run.state, 'oil_filter');

  run = advanceDays(run, 2);
  session = createSession(run);
  const arrived = onHandParts(run.state, 'oil_filter');

  const open = await invokeTool(session, 'manage_shop', {
    action: 'open',
    machineId: MACHINE,
    partId: 'oil_filter',
  });
  run = session.run;
  const jobId = (open.data as { readonly id?: string } | undefined)?.id;

  // Reorder while still on day 3 (one delivered unit remains after the open).
  const reorder = await invokeTool(session, 'manage_shop', {
    action: 'order',
    partId: 'oil_filter',
    quantity: 5,
  });
  run = session.run;
  const lineAfterReorder = shopFor(run.state).parts.find(
    (line) => line.partId === 'oil_filter',
  );
  const onHandAfterReorder = onHandParts(run.state, 'oil_filter');

  const secondOpen = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'open',
      machineId: MACHINE,
      partId: 'oil_filter',
    }),
  );

  run = advanceDays(run, 1);
  session = createSession(run);
  const complete = brief(
    await invokeTool(session, 'manage_shop', {
      action: 'complete',
      jobId: jobId ?? '',
    }),
  );

  out.stage1 = {
    day1InTransit: inTransit,
    day3Arrived: arrived,
    open: brief(open),
    reorder: brief(reorder),
    lineAfterReorder: lineAfterReorder ?? null,
    onHandAfterReorder,
    secondOpen,
    complete,
  };
}

/* ------------------------------------------------------------------ */
/* Stage 2: due window gates deferral, haircut reaches NAV             */
/* ------------------------------------------------------------------ */
{
  let run = await createRun({ seed: SEED });
  let session = createSession(run);
  const navBefore = navSnapshot(run);
  const breakdownBefore = (await invokeTool(session, 'get_nav_breakdown', {}))
    .data as { components?: { machinery?: number; structures?: number } };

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

  // Day 1 is inside a 1..1 window: deferral is accepted and the debt haircuts
  // the asset base immediately.
  const inWindow = brief(
    await invokeTool(session, 'defer_upkeep', {
      itemId: 'probe-in-window',
      category: 'machinery',
      hours: 4,
      materialsCostCents: 10_000,
      debtPoints: 25,
      dueStartDay: 1,
      dueEndDay: 1,
    }),
  );
  run = session.run;
  const navAfterDefer = navSnapshot(run);
  const breakdownAfterDefer = (await invokeTool(session, 'get_nav_breakdown', {}))
    .data as { components?: { machinery?: number; structures?: number } };
  const getUpkeep = brief(
    await invokeTool(createSession(run), 'get_upkeep', {}),
  );
  const item = (run.state.upkeep?.items ?? []).find(
    (entry) => entry.id === 'probe-in-window',
  ) as UpkeepItem | undefined;
  const obsAfterDefer = buildObservation(run.state) as {
    v6?: { upkeep?: Record<string, unknown> };
  };

  // Advance two days: day 1 night is still inside the window; day 2 night is
  // the first tick after the window closed, so the accrual posts.
  run = advanceDays(run, 2);
  const accrualPostings = run.state.ledger.postings.filter((posting) =>
    posting.memo.includes('Upkeep deferred accrual'),
  );

  out.stage2 = {
    navBefore,
    navAfterDefer,
    deferNavDelta: navAfterDefer.navCents - navBefore.navCents,
    machineryBefore: breakdownBefore.components?.machinery ?? null,
    machineryAfterDefer: breakdownAfterDefer.components?.machinery ?? null,
    structuresBefore: breakdownBefore.components?.structures ?? null,
    structuresAfterDefer: breakdownAfterDefer.components?.structures ?? null,
    outOfWindow,
    inWindow,
    windowOpenOnDay1: item === undefined ? null : dueWindowOpen(item, 1),
    getUpkeep,
    observationUpkeep: obsAfterDefer.v6?.upkeep ?? null,
    accrualPostingCount: accrualPostings.length,
    accrualPostings: accrualPostings.map((posting) => posting.memo),
  };
}

console.log(JSON.stringify(out, null, 2));
