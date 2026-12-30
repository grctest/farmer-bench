/**
 * Fixed-seed (seed 1) full-year stored-quality probe using real night ticks
 * and real dispatcher tools.
 *
 * Three scenarios on the same seed-1 run shape (one 1000-bu corn_early lot
 * with a storage-quality record starting day 1):
 *
 *   EARLY  — settle at day 1 (US No. 1)
 *   LATE   — hold to day 365 (aged by the real nightly market pass), settle
 *   DRIED  — dry at day 84, hold to day 365, settle
 *
 * Day-phase ticks are skipped (the audit lens is the nightly storage-quality
 * path); every simulated day still runs its real engine Night tick whenever
 * it is the day's last tick. No source, catalog or config is modified.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer/probes/probe-full-year-fast.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const makeSession = async () => {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  const lotId = 'L-PROBE-1';
  const injected = {
    id: lotId,
    productId: 'corn_early',
    quantity: 1000,
    unit: 'bu',
    grade: 'US No. 1',
    moisturePct: 15,
    valueCents: 1000 * 460,
    storageStructureId: 'grain_bin_hopper',
    storageQuality: {
      cropId: 'corn_early',
      handlingClass: 'grain',
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
  };
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [...session.run.state.inventory, injected as any],
    },
  };
  return { session, lotId };
};

type S = Awaited<ReturnType<typeof makeSession>>;
const st = (s: S) => s.session.run.state as any;

const runNightsTo = (s: S, targetDay: number, startDay: number) => {
  let simDay = startDay;
  while (simDay < targetDay) {
    const nightTick = (simDay - 1) * 4 + 3;
    s.session.run = {
      ...s.session.run,
      state: {
        ...s.session.run.state,
        clock: clockAtTick(nightTick),
      },
    };
    s.session.run = endPhase(
      s.session.run,
      s.session.systems,
      s.session.expectedSystems,
      { validate: false },
    );
    simDay += 1;
  }
};

const settleAtElevator = async (s: S, label: string) => {
  const lotId = s.lotId;
  // Move the lot to the elevator (the haul has already been completed by the
  // harness; this is the storage-location precondition settle_elevator checks).
  s.session.run = {
    ...s.session.run,
    state: {
      ...s.session.run.state,
      inventory: (s.session.run.state as any).inventory.map((l: any) =>
        l.id === lotId ? { ...l, storageStructureId: 'elevator' } : l,
      ),
    },
  };
  const lot = st(s).inventory.find((l: any) => l.id === lotId);
  const quote = await invokeTool(s.session, 'get_spot_quote', { lotId });
  const cashBefore = st(s).finance.cashCents;
  const settled = await invokeTool(s.session, 'settle_elevator', {
    lotId,
    crop: 'corn_early',
    inspect: false,
  });
  log(label, {
    clock: st(s).clock,
    lot: {
      quantity: lot?.quantity,
      grade: lot?.grade,
      moisturePct: lot?.moisturePct,
      storageLossPct: lot?.storageQuality?.storageLossPct ?? null,
    },
    quote: quote.data,
    settleCode: settled.code,
    settle: settled.data,
    cashBefore,
    cashAfter: st(s).finance.cashCents,
    cashDelta: st(s).finance.cashCents - cashBefore,
  });
};

// ---- EARLY: sell at day 1 ------------------------------------------------
{
  const s = await makeSession();
  // The clock is already day 1 morning (tick 0).
  await settleAtElevator(s, 'EARLY_DAY_1');
}

// ---- LATE: hold 364 nights, sell at day 365 ------------------------------
{
  const s = await makeSession();
  runNightsTo(s, 365, 1);
  const lot = st(s).inventory.find((l: any) => l.id === s.lotId);
  log('LATE_DAY_365_PRE_SALE', {
    clock: st(s).clock,
    lot: {
      quantity: lot?.quantity,
      grade: lot?.grade,
      moisturePct: lot?.moisturePct,
      storageLossPct: lot?.storageQuality?.storageLossPct ?? null,
    },
  });
  await settleAtElevator(s, 'LATE_DAY_365');
  log('LATE_DAY_365_FINAL', {
    cash: st(s).finance.cashCents,
    nav: computeNav(st(s)).total,
    standing: st(s).extendedSystems?.marketSalePaths?.counterpartyStanding ?? null,
  });
}

// ---- DRIED: dry at day 84, hold to day 365, sell -------------------------
{
  const s = await makeSession();
  runNightsTo(s, 84, 1);
  const dry = await invokeTool(s.session, 'manage_storage', {
    action: 'dry',
    lotId: s.lotId,
    targetMoisturePct: 12,
  });
  log('DRIED_AT_DAY_84', { code: dry.code, data: dry.data });
  runNightsTo(s, 365, 84);
  const lot = st(s).inventory.find((l: any) => l.id === s.lotId);
  log('DRIED_DAY_365_PRE_SALE', {
    clock: st(s).clock,
    lot: {
      quantity: lot?.quantity,
      grade: lot?.grade,
      moisturePct: lot?.moisturePct,
      storageLossPct: lot?.storageQuality?.storageLossPct ?? null,
    },
  });
  await settleAtElevator(s, 'DRIED_DAY_365');
  log('DRIED_DAY_365_FINAL', {
    cash: st(s).finance.cashCents,
    nav: computeNav(st(s)).total,
    standing: st(s).extendedSystems?.marketSalePaths?.counterpartyStanding ?? null,
  });
}
