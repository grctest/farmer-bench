/**
 * Fixed-seed dispatcher probe: advice signal -> delivered signal -> sale.
 *
 * Seed '1'. Buys a price read, lets the lag deliver it, then sells the same
 * probed corn lot twice from identical state: once with the signalRef and once
 * without, and compares the engine quote, effective price and cash delta.
 * Also exercises caller-price rejection and unknown/stale signal refusals.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer/probes/probe-signal-to-sale.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { marketPrice } from '../../../../src/farmbench/engine/markets.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmRun } from '../../../../src/farmbench/engine/facade.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

// Correct the clock to a day with warm moisture so a corn lot sells cleanly.
const buy = await invokeTool(session, 'get_advice', {
  source: 'market_analyst',
  topic: 'price',
  crop_id: 'corn',
});
const buyData = buy.data as Record<string, unknown>;
const signalRef = String(buyData['signalRef'] ?? '');

// Advance through two days: the lag-1 signal is delivered by the day-2 night pass.
for (let day = 0; day < 2; day += 1) {
  await invokeTool(session, 'advance_one_day', {});
}

const stateAfterDelivery = session.run.state;
const delivered = stateAfterDelivery.extendedSystems?.infoNetwork?.deliveredSignals ?? {};
const signal = delivered[signalRef];
const clock = stateAfterDelivery.clock;

console.log('DELIVERY', JSON.stringify({
  clock,
  signalRef,
  deliveredCount: Object.keys(delivered).length,
  signal: signal === undefined ? null : {
    topic: signal.topic,
    sourceId: signal.sourceId,
    value: signal.observation.value,
    errorBand: signal.observation.errorBand,
    accuracy: signal.accuracy,
    claimedAt: signal.truthObservedAt,
    observedAt: signal.observedAt,
    expiresAt: signal.expiresAt,
    signalExpiry: signal.signalExpiry,
    capBps: signal.capBps,
    standingEffect: signal.standingEffect,
  },
}, null, 2));

// Move into the evening phase, which is the only phase sell_spot is allowed in.
await invokeTool(session, 'end_phase', {});
await invokeTool(session, 'end_phase', {});

const livePrice = marketPrice(session.run.state.market!, 'corn');
console.log('LIVE_QUOTE_AT_SALE', JSON.stringify({
  clock: session.run.state.clock,
  cornPriceCents: livePrice,
}));

const probeLot = {
  id: 'L-ADVICE-CORN-1',
  productId: 'corn',
  quantity: 1000,
  unit: 'bu',
  valueCents: 500000,
  grade: 'US No. 1',
  moisturePct: 14,
  testWeight: 56,
};

function withLot(source: FarmRun): FarmRun {
  return {
    ...source,
    state: {
      ...source.state,
      inventory: [...source.state.inventory, { ...probeLot }],
    },
  } as FarmRun;
}

const signalRun = withLot(session.run);
const controlRun = withLot({
  ...session.run,
  state: structuredClone(session.run.state),
} as FarmRun);

const signalSession = createSession(signalRun);
const controlSession = createSession(controlRun);

const cashBeforeGuided = signalSession.run.state.finance.cashCents;
const guided = await invokeTool(signalSession, 'sell_spot', {
  crop: 'corn',
  lotId: probeLot.id,
  quantity: 1000,
  signalRef,
});
const cashAfterGuided = signalSession.run.state.finance.cashCents;

const cashBeforeControl = controlSession.run.state.finance.cashCents;
const control = await invokeTool(controlSession, 'sell_spot', {
  crop: 'corn',
  lotId: probeLot.id,
  quantity: 1000,
});
const cashAfterControl = controlSession.run.state.finance.cashCents;

const pick = (envelope: typeof guided) => {
  const data = (envelope.data ?? {}) as Record<string, unknown>;
  return {
    code: envelope.code,
    ok: envelope.ok,
    effectivePriceCentsPerUnit: data['effectivePriceCentsPerUnit'],
    advicePriceMultiplier: data['advicePriceMultiplier'],
    capBps: data['capBps'],
    settlementCents: data['settlementCents'],
    cashDelta: undefined as number | undefined,
  };
};
const guidedPick = pick(guided);
guidedPick.cashDelta = cashAfterGuided - cashBeforeGuided;
const controlPick = pick(control);
controlPick.cashDelta = cashAfterControl - cashBeforeControl;

console.log('SALE_COMPARISON', JSON.stringify({
  guided: guidedPick,
  control: controlPick,
  priceDeltaCents:
    typeof guidedPick.effectivePriceCentsPerUnit === 'number' &&
    typeof controlPick.effectivePriceCentsPerUnit === 'number'
      ? guidedPick.effectivePriceCentsPerUnit - controlPick.effectivePriceCentsPerUnit
      : null,
  cashDeltaDifference: (guidedPick.cashDelta ?? 0) - (controlPick.cashDelta ?? 0),
}, null, 2));

// Caller-supplied price must be refused before any state change.
const badPrice = await invokeTool(signalSession, 'sell_spot', {
  crop: 'corn',
  quantity: 10,
  priceCentsPerUnit: 999_999,
});
console.log('CALLER_PRICE', JSON.stringify({ code: badPrice.code, data: badPrice.data }));

const bogusSignal = await invokeTool(signalSession, 'sell_spot', {
  crop: 'corn',
  quantity: 10,
  signalRef: 'signal:does-not-exist',
});
console.log('UNKNOWN_SIGNAL', JSON.stringify({ code: bogusSignal.code, data: bogusSignal.data }));

const wrongCropSignal = await invokeTool(signalSession, 'sell_spot', {
  crop: 'soybeans',
  quantity: 10,
  signalRef,
});
console.log('WRONG_CROP_SIGNAL', JSON.stringify({ code: wrongCropSignal.code, data: wrongCropSignal.data }));

// Re-start from the delivered morning state, advance well past the signal
// freshness window, move into the evening sale phase, and retry the sale.
const staleSession = createSession(withLot({
  ...session.run,
  state: structuredClone(stateAfterDelivery),
} as FarmRun));
for (let day = 0; day < 6; day += 1) {
  await invokeTool(staleSession, 'advance_one_day', {});
}
await invokeTool(staleSession, 'end_phase', {});
await invokeTool(staleSession, 'end_phase', {});
await invokeTool(staleSession, 'sell_spot', {
  crop: 'corn',
  quantity: 10,
  signalRef,
}).then((r) => console.log('STALE_PROBE_PHASE', staleSession.run.state.clock.phase));
const stale = await invokeTool(staleSession, 'sell_spot', {
  crop: 'corn',
  quantity: 10,
  signalRef,
});
console.log('STALE_SIGNAL', JSON.stringify({
  clock: staleSession.run.state.clock,
  code: stale.code,
  data: stale.data,
}));
