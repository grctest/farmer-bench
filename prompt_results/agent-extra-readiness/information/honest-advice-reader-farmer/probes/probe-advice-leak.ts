/** Fixed-seed --seed 1 probe: does get_advice leak hidden truth indirectly? */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  availableToolsForState,
  TOOL_REGISTRY,
} from '../../../../src/farmbench/tools/registry.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../../../src/farmbench/engine/markets.ts';
import {
  PUBLISHED_ADVICE_SOURCES,
} from '../../../../src/farmbench/engine/info-network.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const registryNames = TOOL_REGISTRY.map((t) => t.name);
const availableMorning = availableToolsForState(run.state, 'morning').map(
  (t) => t.name,
);

function canonicalTruth(topic: string): number {
  const state = session.run.state;
  if (topic === 'price') {
    const market = state.market ?? createMarketState();
    return marketPrice(market, marketCrop('corn'));
  }
  if (topic === 'yield') {
    return state.fields.reduce(
      (total, field) =>
        total + (field.cropStand?.cumulativeQuality ?? 0) * field.acres,
      0,
    );
  }
  return state.finance.cashCents / 100;
}

function hasKeyDeep(value: unknown, key: string): boolean {
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((v) => hasKeyDeep(v, key));
  const record = value as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(record, key)) return true;
  return Object.values(record).some((v) => hasKeyDeep(v, key));
}

const free = await invokeTool(session, 'get_advice', {});
const freeData = free.ok ? (free.data as Record<string, unknown>) : {};
const sources = (freeData['sources'] as unknown[]) ?? [];

const topics = ['price', 'yield', 'finance'];
const reconResults: Array<Record<string, unknown>> = [];
let literalTruthKeyHits = 0;
let candidateSetContainsTruth = 0;
let trials = 0;
const candidatesByTopic: Record<string, Array<{ source: string; set: number[]; truth: number }>> = {
  price: [],
  yield: [],
};

for (const source of PUBLISHED_ADVICE_SOURCES) {
  for (const topic of topics) {
    const truthBefore = canonicalTruth(topic);
    const res = await invokeTool(session, 'get_advice', {
      source: source.id,
      topic,
    });
    if (!res.ok) {
      reconResults.push({ source: source.id, topic, ok: false, code: res.code });
      continue;
    }
    const data = res.data as Record<string, unknown>;
    const obs = data['observation'] as Record<string, unknown> | undefined;
    if (obs === undefined) {
      reconResults.push({ source: source.id, topic, ok: true, noObservation: true });
      continue;
    }
    const value = obs['value'] as number;
    const error = obs['error'] as number;
    const cMinus = Math.round((value - error) * 100) / 100;
    const cPlus = Math.round((value + error) * 100) / 100;
    const contains =
      Math.abs(cMinus - truthBefore) < 0.011 ||
      Math.abs(cPlus - truthBefore) < 0.011;
    trials += 1;
    if (contains) candidateSetContainsTruth += 1;
    if (hasKeyDeep(data, 'truth')) literalTruthKeyHits += 1;
    reconResults.push({
      source: source.id,
      topic,
      observationKeys: Object.keys(obs).sort(),
      publishedValue: value,
      publishedError: error,
      publishedBias: obs['bias'],
      publishedAccuracy: obs['accuracy'],
      liveTruthBeforeCall: truthBefore,
      candidate_value_minus_error: cMinus,
      candidate_value_plus_error: cPlus,
      truthInTwoElementCandidateSet: contains,
    });
    if (topic === 'price' || topic === 'yield') {
      candidatesByTopic[topic].push({ source: source.id, set: [cMinus, cPlus], truth: truthBefore });
    }
  }
}

function intersect(cands: Array<{ source: string; set: number[]; truth: number }>) {
  const truth = cands[0]?.truth;
  const byMinus = cands.map((c) => c.set[0]);
  const byPlus = cands.map((c) => c.set[1]);
  const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
  return {
    nSources: cands.length,
    truth,
    minusCandidateSpread: Math.round(spread(byMinus) * 100) / 100,
    plusCandidateSpread: Math.round(spread(byPlus) * 100) / 100,
    minusCandidates: byMinus,
    plusCandidates: byPlus,
    minusPinsTruth: Math.abs(byMinus.reduce((a, b) => a + b, 0) / byMinus.length - (truth ?? 0)) < 0.05,
  };
}

const observationCall = await invokeTool(session, 'get_observation', {});
console.log(
  JSON.stringify(
    {
      seed: '1',
      getAdviceRegistered: registryNames.includes('get_advice'),
      getAdviceAvailableMorning: availableMorning.includes('get_advice'),
      freeReadOk: free.ok,
      publishedSourceCount: sources.length,
      freeReadHasTruthKey: hasKeyDeep(freeData, 'truth'),
      observationHasAdviceField: hasKeyDeep(observationCall.data, 'advice'),
      clockAfterProbe: session.run.state.clock,
      trials,
      candidateSetContainsTruth,
      literalTruthKeyHits,
      priceIntersection: intersect(candidatesByTopic.price),
      yieldIntersection: intersect(candidatesByTopic.yield),
      reconResults,
    },
    null,
    2,
  ),
);
