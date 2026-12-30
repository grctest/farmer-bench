/**
 * Fixed-seed dispatcher probe: observation orientation, advice delivery,
 * pending->delivered visibility, and seeded rumour reliability/claims.
 *
 * Seed '1', day 1 morning. In-memory only; nothing persists.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer/probes/probe-rumour-and-delivery.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const freshObs = await invokeTool(session, 'get_observation', {});
const freshData = freshObs.data as Record<string, unknown>;
const freshSales = freshData['sales'] as Record<string, unknown> | undefined;
console.log('FRESH_OBSERVATION', JSON.stringify({
  infoSlicePresent: freshData['info'] !== undefined,
  marketingSlicePresent: freshSales?.['marketing'] !== undefined,
  rumourCount: Array.isArray(freshData['rumours']) ? (freshData['rumours'] as unknown[]).length : null,
  rumourClaims: Array.isArray(freshData['rumours'])
    ? (freshData['rumours'] as Record<string, unknown>[]).map((r) => ({
        tag: r['tag'],
        reliability: r['reliability'],
        confidence: r['confidence'],
        claim: r['claim'] ?? null,
      }))
    : null,
}, null, 2));

const buy = await invokeTool(session, 'get_advice', {
  source: 'market_analyst',
  topic: 'price',
  crop_id: 'corn',
});
const buyData = buy.data as Record<string, unknown>;
const signalRef = String(buyData['signalRef'] ?? '');

const afterBuyObs = await invokeTool(session, 'get_observation', {});
const afterBuyInfo = (afterBuyObs.data as Record<string, unknown>)['info'] as
  | Record<string, unknown>
  | undefined;
const afterBuyMarketing = ((afterBuyObs.data as Record<string, unknown>)['sales'] as
  | Record<string, unknown>
  | undefined)?.['marketing'] as Record<string, unknown> | undefined;

console.log('AFTER_BUY_OBSERVATION', JSON.stringify({
  clock: session.run.state.clock,
  infoSlicePresent: afterBuyInfo !== undefined,
  adviceSourcesCount: Array.isArray(afterBuyInfo?.['adviceSources'])
    ? (afterBuyInfo?.['adviceSources'] as unknown[]).length
    : null,
  adviceSourceSample: Array.isArray(afterBuyInfo?.['adviceSources'])
    ? (afterBuyInfo?.['adviceSources'] as Record<string, unknown>[]).slice(0, 2)
    : null,
  pendingAdvice: afterBuyInfo?.['pendingAdvice'],
  adviceReads: afterBuyInfo?.['adviceReads'],
  marketingAdviceSignal: afterBuyMarketing?.['adviceSignal'] ?? null,
}, null, 2));

// Determinism: the same day must emit the same seeded rumour briefing.
const obsAgain = await invokeTool(session, 'get_observation', {});
const rumA = JSON.stringify((afterBuyObs.data as Record<string, unknown>)['rumours']);
const rumB = JSON.stringify((obsAgain.data as Record<string, unknown>)['rumours']);
console.log('RUMOUR_DETERMINISM', JSON.stringify({ identical: rumA === rumB }));

// Advance two days: the lag-1 signal must be delivered by the day-2 night pass.
for (let day = 0; day < 2; day += 1) {
  await invokeTool(session, 'advance_one_day', {});
}

const deliveredObs = await invokeTool(session, 'get_observation', {});
const deliveredData = deliveredObs.data as Record<string, unknown>;
const deliveredInfo = deliveredData['info'] as Record<string, unknown> | undefined;
const deliveredMarketing = (deliveredData['sales'] as
  | Record<string, unknown>
  | undefined)?.['marketing'] as Record<string, unknown> | undefined;
const deliveredRumours = deliveredData['rumours'] as Record<string, unknown>[] | undefined;

const priceRumour = deliveredRumours?.find((r) => r['tag'] === 'price');
const claim = priceRumour?.['claim'] as Record<string, unknown> | undefined;
const closeHistory = session.run.state.market?.closeHistory ?? [];
let actualDirection: string | null = null;
if (claim !== undefined) {
  const from = claim['from'] as { yearIndex: number; day: number };
  const to = claim['to'] as { yearIndex: number; day: number };
  const closes = closeHistory
    .filter((c) => c.yearIndex === to.yearIndex && c.day <= to.day)
    .sort((a, b) => a.day - b.day);
  const last = closes[closes.length - 1];
  const prev = closes[closes.length - 2];
  const subjectId = String(claim['subjectId']);
  if (last !== undefined && prev !== undefined) {
    const before = prev.pricesCents[subjectId];
    const after = last.pricesCents[subjectId];
    if (typeof before === 'number' && typeof after === 'number') {
      actualDirection = after > before ? 'up' : after < before ? 'down' : 'unchanged';
    }
  }
  void from;
}

console.log('AFTER_DELIVERY_OBSERVATION', JSON.stringify({
  clock: session.run.state.clock,
  pendingAdvice: deliveredInfo?.['pendingAdvice'] ?? null,
  adviceSourceCount: Array.isArray(deliveredInfo?.['adviceSources'])
    ? (deliveredInfo?.['adviceSources'] as unknown[]).length
    : null,
  marketingAdviceSignal: deliveredMarketing?.['adviceSignal'] ?? null,
  rumourCount: deliveredRumours?.length ?? null,
  priceRumour: priceRumour ?? null,
  claimActualDirection: actualDirection,
  claimMatches: claim !== undefined && actualDirection !== null
    ? claim['direction'] === actualDirection
    : null,
  deliverableSignalRef: signalRef,
}, null, 2));
