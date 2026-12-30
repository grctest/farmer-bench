/**
 * Fixed-seed (seed 1) dispatcher probe for the futures-curve audit.
 *
 * Every agent decision (curve read, buy, close, roll, positions read,
 * observation read) goes through the public dispatcher `invokeTool` surface.
 * The 365-day clock is advanced with the engine `endPhase` using the standard
 * markets/finance/climate/events systems, because the full 1m raster kernel is
 * ~22s per day in this container and does not touch futures pricing.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/futures-curve-farmer/probes/probe-futures-curve.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../../src/farmbench/engine/ledger.ts';
import {
  FUTURES_CARRY_BPS_PER_DAY,
  futuresMarkPriceCents,
  marketPrice,
} from '../../../../src/farmbench/engine/markets.ts';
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
const log = (label: string, payload: unknown): void => {
  console.log(`${label} ${JSON.stringify(payload)}`);
};

const fastSystems = createStandardSystems().filter((system) =>
  ['markets', 'finance', 'climate', 'events'].includes(system.name),
);

function advancePhaseFast(): void {
  session.run = endPhase(session.run, fastSystems);
}

function advanceDaysFast(days: number): void {
  for (let day = 0; day < days; day += 1) {
    for (let phase = 0; phase < 4; phase += 1) advancePhaseFast();
  }
}

/** Advances in whole phases until the given crop-year day opens at morning. */
function advanceToMorning(targetDay: number): void {
  let guard = 0;
  while (
    !(state().clock.day === targetDay && state().clock.phase === 'morning')
  ) {
    advancePhaseFast();
    guard += 1;
    if (guard > 2000) throw new Error('advanceToMorning failed');
  }
}

/** Advances one full day from the current morning to the next morning. */
function advanceOneMorning(): void {
  for (let phase = 0; phase < 4; phase += 1) advancePhaseFast();
  if (state().clock.phase !== 'morning') {
    throw new Error(`expected morning, got ${state().clock.phase}`);
  }
}

function spot(): number {
  return marketPrice(state().market ?? { pricesCents: {} }, 'corn');
}

function positionSnapshot(positionId: string): Record<string, unknown> | null {
  const s = state();
  const position = (s.market?.positions ?? []).find((p) => p.id === positionId);
  if (position === undefined) return null;
  const mark = futuresMarkPriceCents(
    s.market ?? { pricesCents: {} },
    position,
    s.clock.yearIndex,
    s.clock.day,
  );
  const direction = position.side === 'long' ? 1 : -1;
  return {
    id: position.id,
    crop: position.crop,
    side: position.side,
    quantityBu: position.quantityBu,
    expiryDay: position.expiryDay,
    expiryYearIndex: position.expiryYearIndex,
    entryPriceCents: position.entryPriceCents,
    marginCents: position.marginCents,
    markCents: mark,
    unrealizedCents: Math.round(
      (mark - position.entryPriceCents) * position.quantityBu * direction,
    ),
  };
}

log('OPENING', {
  seed: SEED,
  clock: { ...state().clock },
  cashCents: cash(),
  navTotalCents: computeNav(state()).total,
  futuresToolsAvailable: availableToolsForState(state(), state().clock.phase)
    .map((tool) => tool.name)
    .filter((name) => /futures|position/.test(name)),
});

const obs0 = await invokeTool(session, 'get_observation', {});
const obs0Sales = (obs0.data as Record<string, unknown>)['sales'] as
  | Record<string, unknown>
  | undefined;
log('OBSERVATION_BEFORE_POSITION', {
  code: obs0.code,
  salesKeys: Object.keys(obs0Sales ?? {}),
  hasMarketPositions: obs0Sales?.['marketPositions'] !== undefined,
  hasCurveHint: JSON.stringify(obs0Sales ?? {}).includes('futures_curve'),
});

// 1. Orientation: default curve, then the documented crop/deliveryDays args.
const curveDefault = await invokeTool(session, 'get_futures_curve', {
  crop_id: 'corn',
});
log('CURVE_DEFAULT', {
  code: curveDefault.code,
  spotCents: (curveDefault.data as Record<string, unknown>)['spotCents'],
  enablingTool: (curveDefault.data as Record<string, unknown>)['enablingTool'],
  quotes: (curveDefault.data as Record<string, unknown>)['quotes'],
});
const curveCrop = await invokeTool(session, 'get_futures_curve', {
  crop: 'corn',
});
log('CURVE_CROP_ALIAS', {
  code: curveCrop.code,
  issues: (curveCrop.data as Record<string, unknown>)['issues'] ?? null,
});
const curveDays = await invokeTool(session, 'get_futures_curve', {
  crop_id: 'corn',
  deliveryDays: [30, 90, 180],
});
log('CURVE_CUSTOM_DELIVERY_DAYS', {
  code: curveDays.code,
  issues: (curveDays.data as Record<string, unknown>)['issues'] ?? null,
});

// 2/4. Entry price vs spot for near and deferred days, with forged prices.
const cashBeforeBuy = cash();
const nearBuy = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 5000,
  side: 'short',
  deliveryDay: 90,
  priceCentsPerBu: 1,
  entryPriceCents: 1,
});
const nearData = nearBuy.data as Record<string, unknown>;
const nearId = String(nearData['id']);
log('BUY_NEAR_FORGED_PRICE', {
  code: nearBuy.code,
  entryPriceCents: nearData['entryPriceCents'],
  spotPriceCents: nearData['spotPriceCents'],
  quoteSource: nearData['quoteSource'],
  expiryDay: nearData['expiryDay'],
  expiryYearIndex: nearData['expiryYearIndex'],
  ignoredArgs: nearData['ignoredArgs'] ?? null,
  cashDeltaCents: cash() - cashBeforeBuy,
  marginLedgerCents: accountBalanceCents(state().ledger, 'margin'),
});

const deferredBuy = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 5000,
  side: 'short',
  deliveryDay: 180,
});
const deferredData = deferredBuy.data as Record<string, unknown>;
log('BUY_DEFERRED', {
  code: deferredBuy.code,
  id: deferredData['id'],
  entryPriceCents: deferredData['entryPriceCents'],
  spotPriceCents: deferredData['spotPriceCents'],
  quoteSource: deferredData['quoteSource'],
  differsFromNear: deferredData['entryPriceCents'] !== nearData['entryPriceCents'],
  expiryDay: deferredData['expiryDay'],
  expiryYearIndex: deferredData['expiryYearIndex'],
});
const positionsRead = await invokeTool(session, 'get_futures_positions', {});
log('POSITION_FIELDS_READBACK', { positions: positionsRead.data });

// Same-instant round trip: flat P&L, fees only.
const cashBeforeClose = cash();
const sameInstant = await invokeTool(session, 'close_position', {
  positionId: String(deferredData['id']),
  priceCents: 1,
});
const sameInstantData = sameInstant.data as Record<string, unknown>;
log('SAME_INSTANT_ROUND_TRIP', {
  code: sameInstant.code,
  exitPriceCents: sameInstantData['exitPriceCents'],
  pnlCents: sameInstantData['pnlCents'],
  feeCents: sameInstantData['feeCents'],
  cashDeltaCents: cash() - cashBeforeClose,
  ignoredArgs: sameInstantData['ignoredArgs'] ?? null,
});

// 6. Roll the near position forward to a deferred expiry (engine quotes only).
const cashBeforeRoll = cash();
const rolled = await invokeTool(session, 'roll_futures', {
  positionId: nearId,
  deliveryDay: 180,
});
const rolledData = rolled.data as Record<string, unknown>;
log('ROLL_NEAR_TO_DEFERRED', {
  code: rolled.code,
  data: rolledData,
  exitPriceCents: rolledData['exitPriceCents'],
  entryPriceCents: rolledData['entryPriceCents'],
  spreadCents: rolledData['spreadCents'],
  pnlCents: rolledData['pnlCents'],
  feeCents: rolledData['feeCents'],
  cashDeltaCents: cash() - cashBeforeRoll,
  rolledPosition: positionSnapshot(String(rolledData['newPositionId'] ?? '')),
});

assertLedgerBalanced(state().ledger);
log('LEDGER_AFTER_ROLL', {
  balanced: true,
  cashCents: cash(),
  cashMirrorCents: state().finance.cashCents,
  marginLedgerCents: accountBalanceCents(state().ledger, 'margin'),
});

// Observation while a position is open.
const obsOpen = await invokeTool(session, 'get_observation', {});
const obsOpenSales = (obsOpen.data as Record<string, unknown>)['sales'] as
  | Record<string, unknown>
  | undefined;
log('OBSERVATION_WITH_POSITION', {
  code: obsOpen.code,
  salesKeys: Object.keys(obsOpenSales ?? {}),
  marketPositions: obsOpenSales?.['marketPositions'] ?? null,
});

// 8. Hold the rolled contract to its expiry and capture the settlement posting.
const rollEntryCents = Number(rolledData['entryPriceCents']);
const rolledId = String(rolledData['newPositionId']);
const rolledQty = 5000;
advanceToMorning(180);
log('AT_EXPIRY_MORNING', {
  clock: { ...state().clock },
  spotCents: spot(),
  rolledPosition: positionSnapshot(rolledId),
});
advanceOneMorning();
log('AFTER_EXPIRY_NIGHT', {
  clock: { ...state().clock },
  spotCents: spot(),
  rolledOpen: positionSnapshot(rolledId) !== null,
  rolledPostings: state().ledger.postings
    .filter((posting) => posting.memo.includes(rolledId))
    .map((posting) => ({ memo: posting.memo, entries: posting.entries })),
  rolledNotices: state().notices
    .filter((notice) => notice.message.includes(rolledId))
    .map((notice) => ({ code: notice.code, message: notice.message })),
  rollEntryCents,
  rollQuantityBu: rolledQty,
  expectedPnlAtSpotCents: Math.round((rollEntryCents - spot()) * rolledQty),
  curvePremiumAtEntryCentsPerBu: rollEntryCents - 460,
  carryBpsPerDay: FUTURES_CARRY_BPS_PER_DAY,
});

// 7. Caller-supplied roll price: schema rejects unknown price fields.
const freshBuy = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 1000,
  side: 'short',
  deliveryDay: 220,
});
const freshId = String((freshBuy.data as Record<string, unknown>)['id']);
const freshRollForged = await invokeTool(session, 'roll_futures', {
  positionId: freshId,
  deliveryDay: 300,
  entryPriceCents: 1,
  exitPriceCents: 1,
});
log('ROLL_CALLER_PRICE_REJECTED', {
  code: freshRollForged.code,
  data: freshRollForged.data,
});
const freshRollClean = await invokeTool(session, 'roll_futures', {
  positionId: freshId,
  deliveryDay: 300,
});
log('ROLL_CLEAN_ARGS', { code: freshRollClean.code, data: freshRollClean.data });
const roll2Id = String(
  (freshRollClean.data as Record<string, unknown>)['newPositionId'] ?? '',
);
if (roll2Id.length > 0) {
  await invokeTool(session, 'close_position', { positionId: roll2Id });
}

// Dedicated expiry leg: open a one-day contract and confirm the Night settles it
// from the stored expiry fields through the public dispatcher surface.
const expiryDay = state().clock.day + 1;
const expiryBuy = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 1000,
  side: 'short',
  deliveryDay: expiryDay,
});
const expiryId = String((expiryBuy.data as Record<string, unknown>)['id'] ?? '');
advanceToMorning(expiryDay);
log('ONE_DAY_CONTRACT_BEFORE_EXPIRY', {
  clock: { ...state().clock },
  expiryId,
  buyCode: expiryBuy.code,
  position: positionSnapshot(expiryId),
});
advanceOneMorning();
log('ONE_DAY_CONTRACT_SETTLED', {
  clock: { ...state().clock },
  expiryId,
  openAfter: positionSnapshot(expiryId) !== null,
  expiryPosting: state().ledger.postings
    .filter((posting) => posting.memo === `Futures expiry: ${expiryId}`)
    .map((posting) => ({ memo: posting.memo, entries: posting.entries })),
  expiryNotice: state().notices
    .filter((notice) => notice.code === 'FUTURES_EXPIRY_SETTLED')
    .map((notice) => ({ code: notice.code, message: notice.message })),
});

// 8. Finish the fixed-seed 365-day season.
while (!(state().clock.yearIndex === 1 && state().clock.day === 1)) {
  advancePhaseFast();
}
const finalState = state();
assertLedgerBalanced(finalState.ledger);
const finalFuturesPostings = finalState.ledger.postings.filter((posting) =>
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
  futuresPostingCount: finalFuturesPostings.length,
  futuresPostingMemospreview: finalFuturesPostings.map(
    (posting) => posting.memo,
  ),
  expirySettledNotices: finalState.notices.filter(
    (notice) => notice.code === 'FUTURES_EXPIRY_SETTLED',
  ).length,
  marginNotices: finalState.notices.filter(
    (notice) =>
      notice.code === 'MARGIN_CALL' || notice.code === 'MARGIN_LIQUIDATION',
  ).length,
});

log('PROBE_COMPLETE', {
  seed: SEED,
  result: {
    curveReadable: curveDefault.code === 'OK',
    curveQuoteDiffers:
      deferredData['entryPriceCents'] !== nearData['entryPriceCents'],
    entryFromCurve: nearData['entryPriceCents'] !== nearData['spotPriceCents'],
    rollWorked: rolled.code === 'OK',
    expirySettled: positionSnapshot(rolledId) === null,
    finalNavCents: computeNav(finalState).total,
  },
});
