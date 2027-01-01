/**
 * Fixed-seed (seed=1) probe for the fixed advisor-standing lens.
 *
 * Verifies that advisor standing is derived from each source's persisted
 * reputation, widens the published advice error band (without moving the
 * reported value), publishes the weighting targets, and dampens the
 * advice-led sale price. Also confirms no `truth` key leaks.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/advisor-standing-farmer/probes/probe-advisor-standing-live.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import {
  advanceAdviceNight,
  adviceSalePriceMultiplier,
  type PriceSignal,
} from '../../../../../src/farmbench/engine/market-advice.ts';
import { invokeTool, createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });

function truthKeys(value: unknown, path = ''): string[] {
  const hits: string[] = [];
  if (Array.isArray(value)) {
    for (const [index, entry] of value.entries()) {
      hits.push(...truthKeys(entry, `${path}[${index}]`));
    }
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (key === 'truth') hits.push(`${path}.${key}`);
      hits.push(...truthKeys(child, `${path}.${key}`));
    }
  }
  return hits;
}

function withAdvisorScore(state: FarmState, sourceId: string, score: number): FarmState {
  const existing = state.reputation?.counterparties[sourceId] ?? {
    score: 50,
    defaults: 0,
    violations: 0,
    lastUpdateYearIndex: 0,
    lastUpdateDay: 1,
    lastReason: 'probe',
  };
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [sourceId]: { ...existing, score, lastReason: 'probe' },
      },
    },
  };
}

const report: Record<string, unknown> = { seed, bands: {} };
const bands = report.bands as Record<string, unknown>;

for (const [band, score] of [
  ['trusted', 95],
  ['neutral', 50],
  ['blacklisted', 5],
] as const) {
  const state = withAdvisorScore(base.state, 'crop_consultant', score);
  const session = createSession({ ...base, state });
  const advice = await invokeTool(session, 'get_advice', {
    sourceId: 'crop_consultant',
    topic: 'price',
    crop_id: 'corn',
  });
  const data = advice.code === 'OK' ? (advice.data as Record<string, unknown>) : {};
  const observation = data['observation'] as
    | { value: number; errorBand: number }
    | undefined;
  const ref = typeof data['signalRef'] === 'string' ? data['signalRef'] : '';
  const delivered = advanceAdviceNight(session.run.state, clockAtTick(4));
  const signal = delivered.extendedSystems?.infoNetwork?.deliveredSignals?.[ref];
  const signalObservation = signal?.observation;
  const priceMultiplier =
    signalObservation === undefined
      ? null
      : adviceSalePriceMultiplier(
          signal as PriceSignal,
          Math.round(signalObservation.value * 0.995),
        );
  bands[band] = {
    advisorScore: score,
    advisorStanding: data['advisorStanding'],
    appliedWeighting: data['appliedWeighting'],
    appliedPrecisionBandCents: data['appliedPrecisionBandCents'],
    weightApplication: data['weightApplication'],
    standingEffect: data['standingEffect'],
    creditStanding: data['creditStanding'],
    observation,
    deliveredSignalErrorBand: signalObservation?.errorBand ?? null,
    deliveredStanding: signal?.advisorStanding ?? null,
    salePriceMultiplierAtEngineQuote: priceMultiplier,
    truthKeyHits: truthKeys(advice.data),
  };
}

const networkSession = createSession({
  ...base,
  state: withAdvisorScore(base.state, 'crop_consultant', 5),
});
const network = await invokeTool(networkSession, 'get_info_network', {});
const networkData =
  network.code === 'OK' ? (network.data as Record<string, unknown>) : {};
report.infoNetwork = {
  code: network.code,
  creditStanding: networkData['creditStanding'],
  consultantAdvisorStanding: (
    networkData['advisorStandings'] as readonly { sourceId: string; band: string; weight: number }[] | undefined
  )?.find((entry) => entry.sourceId === 'crop_consultant'),
  standingEffect: networkData['standingEffect'],
};

const standingSession = createSession({
  ...base,
  state: withAdvisorScore(base.state, 'crop_consultant', 5),
});
const standing = await invokeTool(standingSession, 'get_standing', {});
const standingData =
  standing.code === 'OK' ? (standing.data as Record<string, unknown>) : {};
report.getStanding = {
  code: standing.code,
  creditStanding: standingData['creditStanding'],
  consultantAdvisorStanding: (
    standingData['advisorStandings'] as readonly { sourceId: string; band: string; weight: number }[] | undefined
  )?.find((entry) => entry.sourceId === 'crop_consultant'),
};

console.log(JSON.stringify(report, null, 2));
