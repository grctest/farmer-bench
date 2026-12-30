/**
 * Fixed-seed (seed 1) dispatcher probe for the futures margin / mark-to-market /
 * forced-liquidation audit.
 *
 * Wall-clock note: the standard 1m raster kernel is ~14s on every second day in
 * this container, and it does not touch futures margin or market prices. The
 * probe therefore drives the clock for the full 365-day season with the
 * standard engine `endPhase` using only the market, finance, climate and events
 * systems (the exact same market/finance authorities the default run uses).
 * Agent actions still go through the public dispatcher tool surface.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/probes/probe-futures-margin.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../../src/farmbench/engine/ledger.ts';
import {
  FUTURES_INITIAL_MARGIN_RATE,
  futuresMarkPriceCents,
} from '../../../../src/farmbench/engine/markets.ts';
import { futuresMaintenanceFloorCents } from '../../../../src/farmbench/engine/market-system.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../src/farmbench/tools/registry.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const session = createSession(run);
const state = () => session.run.state;
const cash = (): number => accountBalanceCents(state().ledger, 'cash');

const alertLog: Record<string, unknown>[] = [];
const log = (label: string, payload: unknown): void => {
  console.log(`${label} ${JSON.stringify(payload)}`);
};

// A fast clock for the 365-day sweep: market/finance/climate/events only.
const fastSystems = createStandardSystems().filter((system) =>
  ['markets', 'finance', 'climate', 'events'].includes(system.name),
);

function advanceDaysFast(days: number): void {
  for (let day = 0; day < days; day += 1) {
    for (let phase = 0; phase < 4; phase += 1) {
      session.run = endPhase(session.run, fastSystems);
    }
  }
}

function snapshotFutures(): Record<string, unknown> {
  const s = state();
  const market = s.market;
  const positions = market?.positions ?? [];
  return {
    clock: { ...s.clock },
    cashCents: cash(),
    cashMirrorCents: s.finance.cashCents,
    marginLedgerCents: accountBalanceCents(s.ledger, 'margin'),
    accountsPayableCents: accountBalanceCents(s.ledger, 'accounts_payable'),
    navTotalCents: computeNav(s).total,
    cornSpotCents: market?.pricesCents?.['corn'] ?? null,
    positions: positions.map((position) => {
      const markCents = market
        ? futuresMarkPriceCents(
            market,
            position,
            s.clock.yearIndex,
            s.clock.day,
          )
        : position.entryPriceCents;
      const direction = position.side === 'long' ? 1 : -1;
      const unrealizedCents = Math.round(
        (markCents - position.entryPriceCents) *
          position.quantityBu *
          direction,
      );
      const floorCents = futuresMaintenanceFloorCents(
        s,
        position,
        markCents,
      );
      return {
        id: position.id,
        side: position.side,
        quantityBu: position.quantityBu,
        entryPriceCents: position.entryPriceCents,
        marginCents: position.marginCents,
        markCents,
        unrealizedCents,
        equityCents: position.marginCents + unrealizedCents,
        maintenanceFloorCents: floorCents,
        marginCallDeadlineDay: position.marginCallDeadlineDay ?? null,
        marginCallYearIndex: position.marginCallYearIndex ?? null,
        marginCallRisk: position.marginCents + unrealizedCents < floorCents,
      };
    }),
    marginNotices: s.notices
      .filter((notice) => /MARGIN|FUTURES/.test(notice.code))
      .map((notice) => ({
        code: notice.code,
        id: notice.id,
        enablingTool: notice.enablingTool ?? null,
        message: notice.message,
      })),
  };
}

log('OPENING', {
  seed: SEED,
  clock: { ...state().clock },
  cashCents: cash(),
  cashMirrorCents: state().finance.cashCents,
  navTotalCents: computeNav(state()).total,
  futuresToolsAvailable: availableToolsForState(state(), state().clock.phase)
    .map((tool) => tool.name)
    .filter((name) => /futures|position/.test(name)),
});

const obs0 = await invokeTool(session, 'get_observation', {});
const obs0Data = obs0.data as Record<string, unknown>;
log('OBSERVATION_BEFORE_POSITION', {
  code: obs0.code,
  cashCents: obs0Data['cashCents'],
  finance: obs0Data['finance'],
  salesKeys: Object.keys((obs0Data['sales'] as object) ?? {}),
  hasMarketPositions: (obs0Data['sales'] as Record<string, unknown>)?.[
    'marketPositions'
  ] !== undefined,
});

// Schema-valid futures curve read (crop_id), then a camelCase crop attempt.
const curveId = await invokeTool(session, 'get_futures_curve', {
  crop_id: 'corn',
});
log('FUTURES_CURVE_CROP_ID', {
  code: curveId.code,
  spotCents: (curveId.data as Record<string, unknown>)['spotCents'],
  quoteCount: ((curveId.data as Record<string, unknown>)['quotes'] as unknown[])
    ?.length,
  enablingTool: (curveId.data as Record<string, unknown>)['enablingTool'],
  firstQuote: (
    (curveId.data as Record<string, unknown>)['quotes'] as unknown[] | undefined
  )?.[0] ?? null,
});
const curveCrop = await invokeTool(session, 'get_futures_curve', {
  crop: 'corn',
});
log('FUTURES_CURVE_CROP_ALIAS', {
  code: curveCrop.code,
  issues: (curveCrop.data as Record<string, unknown>)['issues'] ?? null,
});
const curveDays = await invokeTool(session, 'get_futures_curve', {
  crop_id: 'corn',
  deliveryDays: [60, 120],
});
log('FUTURES_CURVE_DELIVERY_DAYS', {
  code: curveDays.code,
  issues: (curveDays.data as Record<string, unknown>)['issues'] ?? null,
});

log('POSITIONS_BEFORE_OPEN', (await invokeTool(session, 'get_futures_positions', {})).data);

// Open the short hedge with forged caller prices attached. The engine quote and
// the 8% initial margin must win.
const cashBeforeOpen = cash();
const marginBeforeOpen = accountBalanceCents(state().ledger, 'margin');
const openShort = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 8000,
  side: 'short',
  deliveryDay: 300,
  priceCentsPerBu: 1,
  entryPriceCents: 1,
  priceCents: 1,
});
const openShortData = openShort.data as Record<string, unknown>;
log('BUY_FUTURES_SHORT_WITH_FORGED_PRICE', {
  code: openShort.code,
  data: openShortData,
  cashDeltaCents: cash() - cashBeforeOpen,
  marginLedgerDeltaCents:
    accountBalanceCents(state().ledger, 'margin') - marginBeforeOpen,
  expectedMarginPlusFeeCents:
    Number(openShortData['marginCents'] ?? 0) +
    Number(openShortData['feeCents'] ?? 0),
});

// A profitable long that we hold, a small contract to close voluntarily, and a
// same-week expiry contract.
const openLong = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 8000,
  side: 'long',
  deliveryDay: 300,
});
const openClose = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 4000,
  side: 'short',
  deliveryDay: 60,
});
const openExpiry = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 4000,
  side: 'long',
  deliveryDay: 3,
});
log('OPEN_MORE_POSITIONS', {
  long: { code: openLong.code, id: (openLong.data as Record<string, unknown>)['id'] },
  closeTarget: {
    code: openClose.code,
    id: (openClose.data as Record<string, unknown>)['id'],
  },
  expiryTarget: {
    code: openExpiry.code,
    id: (openExpiry.data as Record<string, unknown>)['id'],
  },
  positions: snapshotFutures(),
});

log('GET_FUTURES_POSITIONS_AFTER_OPEN', (await invokeTool(session, 'get_futures_positions', {})).data);

const obsOpen = await invokeTool(session, 'get_observation', {});
const obsOpenSales = (obsOpen.data as Record<string, unknown>)['sales'] as Record<string, unknown>;
log('OBSERVATION_AFTER_OPEN', {
  code: obsOpen.code,
  marketPositions: obsOpenSales?.['marketPositions'] ?? null,
});

// Walk a few days so the nightly mark moves. Day 3 expiry settles in the Night.
for (let day = 2; day <= 4; day += 1) {
  await invokeTool(session, 'advance_one_day');
  alertLog.push({ label: `DAY_${day}_MORNING`, ...snapshotFutures() });
}
log('AFTER_NIGHT_DAY3_EXPIRY', {
  clock: { ...state().clock },
  positions: snapshotFutures().positions,
  expiryPosting: state().ledger.postings
    .filter((posting) => posting.memo.startsWith('Futures expiry:'))
    .map((posting) => ({
      memo: posting.memo,
      entries: posting.entries,
    })),
});

// Voluntary close with forged caller price: the engine mark must settle.
const closeTargetId = (openClose.data as Record<string, unknown>)['id'];
const closeTarget = (state().market?.positions ?? []).find(
  (position) => position.id === closeTargetId,
);
const cashBeforeClose = cash();
const closeResult = await invokeTool(session, 'close_position', {
  positionId: closeTargetId,
  priceCents: 1,
});
log('CLOSE_POSITION_WITH_FORGED_PRICE', {
  code: closeResult.code,
  targetEntryPriceCents: closeTarget?.entryPriceCents ?? null,
  targetQuantityBu: closeTarget?.quantityBu ?? null,
  data: closeResult.data,
  cashDeltaCents: cash() - cashBeforeClose,
  positionStillOpen: (state().market?.positions ?? []).some(
    (position) => position.id === closeTargetId,
  ),
  closedPosting: state().ledger.postings
    .filter((posting) => posting.memo === `Close futures: ${closeTargetId}`)
    .map((posting) => posting.entries),
});

// Walk day by day through the margin call and liquidation window. Cure the
// first call with deposit_futures_margin, then open a fresh short and let the
// next call run past its deadline.
let curedCallDay: number | null = null;
let liquidationDay: number | null = null;
let marginCallDay: number | null = null;
let cureResult: Record<string, unknown> | null = null;
let freshShortId: string | null = null;
let liquidationData: Record<string, unknown> | null = null;

for (let day = 5; day <= 15; day += 1) {
  await invokeTool(session, 'advance_one_day');
  const snap = snapshotFutures();
  const positions = snap.positions as {
    id: string;
    marginCallDeadlineDay: number | null;
    marginCallRisk: boolean;
  }[];
  const callers = positions.filter(
    (position) => position.marginCallDeadlineDay !== null,
  );
  log(`DAY_${day}_SNAPSHOT`, {
    clock: snap.clock,
    cornSpotCents: snap.cornSpotCents,
    cashCents: snap.cashCents,
    marginLedgerCents: snap.marginLedgerCents,
    accountsPayableCents: snap.accountsPayableCents,
    navTotalCents: snap.navTotalCents,
    positions: positions,
    marginNotices: snap.marginNotices,
  });

  if (marginCallDay === null && callers.length > 0) {
    marginCallDay = day;
    // Observe the margin-call state as an agent would.
    const obsCall = await invokeTool(session, 'get_observation', {});
    const sales = (obsCall.data as Record<string, unknown>)['sales'] as
      | Record<string, unknown>
      | undefined;
    log('MARGIN_CALL_OBSERVATION', {
      clock: { ...state().clock },
      savingPositions: (sales?.['marketPositions'] as Record<string, unknown>)
        ?.futures ?? null,
      marginCallNotices: (state().notices ?? [])
        .filter((notice) => notice.code === 'MARGIN_CALL')
        .map((notice) => ({
          id: notice.id,
          code: notice.code,
          enablingTool: notice.enablingTool ?? null,
          message: notice.message,
        })),
    });

    const called = callers[0];
    const calledSnapshot = (snap.positions as Record<string, unknown>[]).find(
      (position) => position['id'] === called.id,
    );
    const amountCents = Number(
      calledSnapshot?.['maintenanceFloorCents'] ?? 0,
    ) - Number(calledSnapshot?.['equityCents'] ?? 0) + 1;
    if (amountCents > 0) {
      const deposit = await invokeTool(session, 'deposit_futures_margin', {
        positionId: called.id,
        amountCents,
      });
      const after = (state().market?.positions ?? []).find(
        (position) => position.id === called.id,
      );
      cureResult = {
        positionId: called.id,
        depositCode: deposit.code,
        amountCents,
        deadlineAfterDeposit: after?.marginCallDeadlineDay ?? null,
        marginCentsAfter: after?.marginCents ?? null,
        cashAfterCents: cash(),
        marginLedgerAfterCents: accountBalanceCents(state().ledger, 'margin'),
      };
      curedCallDay = day;
      log('MARGIN_CALL_CURED_BY_DEPOSIT', cureResult);
    }
  }

  // After the cure, add a fresh short so the uncured path is exercised too.
  if (
    curedCallDay === day &&
    freshShortId === null &&
    state().market?.positions?.length !== undefined
  ) {
    const fresh = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 6000,
      side: 'short',
      deliveryDay: 300,
    });
    freshShortId = String((fresh.data as Record<string, unknown>)['id'] ?? '');
    log('FRESH_UNCURED_SHORT', {
      code: fresh.code,
      id: freshShortId,
      entryPriceCents: (fresh.data as Record<string, unknown>)['entryPriceCents'],
      marginCents: (fresh.data as Record<string, unknown>)['marginCents'],
    });
  }

  const spot = snapshotFutures();
  const staleDeadline = (
    spot.positions as {
      id: string;
      marginCallDeadlineDay: number | null;
      marginCallRisk: boolean;
    }[]
  ).filter(
    (position) =>
      position.marginCallDeadlineDay !== null && !position.marginCallRisk,
  );
  if (staleDeadline.length > 0) {
    log('STALE_MARGIN_DEADLINE_ON_RECOVERED_POSITION', {
      clock: { ...state().clock },
      staleDeadline,
    });
  }

  const liquidationNotices = (state().notices ?? []).filter(
    (notice) => notice.code === 'MARGIN_LIQUIDATION',
  );
  if (liquidationDay === null && liquidationNotices.length > 0) {
    liquidationDay = day;
    liquidationData = {
      clock: { ...state().clock },
      notices: liquidationNotices.map((notice) => ({
        id: notice.id,
        message: notice.message,
      })),
      ledger: {
        cashCents: cash(),
        marginCents: accountBalanceCents(state().ledger, 'margin'),
        accountsPayableCents: accountBalanceCents(
          state().ledger,
          'accounts_payable',
        ),
      },
      liquidationPosting: state().ledger.postings
        .filter((posting) => posting.memo.startsWith('Futures liquidated:'))
        .map((posting) => ({
          memo: posting.memo,
          entries: posting.entries,
          onceKey: posting.onceKey ?? null,
        })),
      outstandingPositionIds: (state().market?.positions ?? []).map(
        (position) => position.id,
      ),
      navTotalCents: computeNav(state()).total,
    };
    log('FORCED_LIQUIDATION', liquidationData);
  }
}

assertLedgerBalanced(state().ledger);
log('LEDGER_AFTER_EARLY_WINDOW', {
  balanced: true,
  cashLedgerCents: cash(),
  cashMirrorCents: state().finance.cashCents,
  marginLedgerCents: accountBalanceCents(state().ledger, 'margin'),
  marginOnOpenPositionsCents: (state().market?.positions ?? []).reduce(
    (total, position) => total + position.marginCents,
    0,
  ),
  accountsPayableCents: accountBalanceCents(state().ledger, 'accounts_payable'),
  navTotalCents: computeNav(state()).total,
});

// Advance to day 300 with the fast market/finance clock, then open one more
// position to exercise a voluntary close late in the season.
const advanceToDay = (target: number): void => {
  while (state().clock.day < target) advanceDaysFast(1);
};
advanceToDay(300);
log('DAY_300', snapshotFutures());

const lateOpen = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 2000,
  side: 'short',
  deliveryDay: 365,
});
const lateId = String((lateOpen.data as Record<string, unknown>)['id'] ?? '');
advanceDaysFast(30);
const cashBeforeLateClose = cash();
const lateClose = await invokeTool(session, 'close_position', {
  positionId: lateId,
});
log('LATE_VOLUNTARY_CLOSE', {
  openCode: lateOpen.code,
  closeCode: lateClose.code,
  closeData: lateClose.data,
  cashDeltaCents: cash() - cashBeforeLateClose,
});

// Walk out the rest of the fixed-seed season.
while (!(state().clock.yearIndex === 1 && state().clock.day === 1)) {
  advanceDaysFast(1);
}
const finalState = state();
assertLedgerBalanced(finalState.ledger);
const futuresPostings = finalState.ledger.postings.filter((posting) =>
  /Futures|futures/.test(posting.memo),
);
log('YEAR_END', {
  clock: finalState.clock,
  cashCents: accountBalanceCents(finalState.ledger, 'cash'),
  cashMirrorCents: finalState.finance.cashCents,
  marginLedgerCents: accountBalanceCents(finalState.ledger, 'margin'),
  accountsPayableCents: accountBalanceCents(
    finalState.ledger,
    'accounts_payable',
  ),
  navTotalCents: computeNav(finalState).total,
  openPositions: (finalState.market?.positions ?? []).length,
  futuresPostingCount: futuresPostings.length,
  futuresPostingMemospreview: futuresPostings.slice(0, 12).map((posting) => posting.memo),
  marginNoticeCounts: {
    marginCall: finalState.notices.filter((notice) => notice.code === 'MARGIN_CALL')
      .length,
    liquidation: finalState.notices.filter(
      (notice) => notice.code === 'MARGIN_LIQUIDATION',
    ).length,
    expirySettled: finalState.notices.filter(
      (notice) => notice.code === 'FUTURES_EXPIRY_SETTLED',
    ).length,
  },
  futuresMarginRate: FUTURES_INITIAL_MARGIN_RATE,
  marginCallDay,
  curedCallDay,
  liquidationDay,
});

log('PROBE_COMPLETE', {
  seed: SEED,
  result: {
    marginCallObserved: marginCallDay !== null,
    cureObserved: cureResult !== null,
    forcedLiquidationObserved: liquidationDay !== null,
    finalNavCents: computeNav(finalState).total,
  },
});
