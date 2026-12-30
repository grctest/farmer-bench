/**
 * Fixed-seed dispatcher probe: orientation, source table, advice observation
 * and rumour reliability on the live tool surface.
 *
 * Seed '1', day 1 morning. In-memory only; nothing persists.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer/probes/probe-orientation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = session.run.state;

const tools = availableTools(session);
const observation = await invokeTool(session, 'get_observation', {});
const obsData = observation.data as Record<string, unknown>;

console.log(JSON.stringify({
  seed: '1',
  clock: state.clock,
  toolsExposed: {
    get_advice: tools.includes('get_advice'),
    get_value_of_information: tools.includes('get_value_of_information'),
    sell_spot: tools.includes('sell_spot'),
    get_observation: tools.includes('get_observation'),
  },
  observationAdviceSources: Array.isArray(obsData['adviceSources'])
    ? (obsData['adviceSources'] as Record<string, unknown>[]).map((s) => ({
        id: s['id'],
        accuracy: s['accuracy'],
        bias: s['bias'],
        lagDays: s['lagDays'],
        costCents: s['costCents'],
      }))
    : null,
  observationRumours: Array.isArray(obsData['rumours'])
    ? (obsData['rumours'] as Record<string, unknown>[]).map((r) => ({
        tag: r['tag'],
        reliability: r['reliability'],
        confidence: r['confidence'],
        evidenceStrength: r['evidenceStrength'],
        stale: r['stale'],
        claim: r['claim'],
      }))
    : null,
}, null, 2));

const guide = await invokeTool(session, 'get_advice', {});
const guideData = guide.data as Record<string, unknown>;
console.log('GET_ADVICE_GUIDE', JSON.stringify({
  code: guide.code,
  sourceCount: Array.isArray(guideData['sources']) ? (guideData['sources'] as unknown[]).length : null,
  capBps: guideData['capBps'],
  advisoryOnly: guideData['advisoryOnly'],
  sources: guideData['sources'],
}, null, 2));

const read = await invokeTool(session, 'get_advice', {
  source: 'market_analyst',
  topic: 'price',
  crop_id: 'corn',
});
const readData = read.data as Record<string, unknown>;
console.log('GET_ADVICE_PRICE_READ', JSON.stringify({
  code: read.code,
  costCents: readData['costCents'],
  ownerHours: readData['ownerHours'],
  lagDays: readData['lagDays'],
  dueAt: readData['dueAt'],
  decisionUsable: readData['decisionUsable'],
  provisional: readData['provisional'],
  signalRef: readData['signalRef'],
  capBps: readData['capBps'],
  accuracy: readData['accuracy'],
  bias: readData['bias'],
  observation: readData['observation'],
  observationFidelity: readData['observationFidelity'],
  errorBandBeforeSensor: readData['errorBandBeforeSensor'],
  errorBandAfterSensor: readData['errorBandAfterSensor'],
  provisionalLabelDay: readData['provisionalLabelDay'],
}, null, 2));

const dup = await invokeTool(session, 'get_advice', {
  source: 'market_analyst',
  topic: 'price',
  crop_id: 'corn',
});
console.log('DUPLICATE_READ', JSON.stringify({ code: dup.code, data: dup.data }));

const unknown = await invokeTool(session, 'get_advice', {
  source: 'not_a_source',
  topic: 'price',
});
console.log('UNKNOWN_SOURCE', JSON.stringify({ code: unknown.code, data: unknown.data }));

const voi = await invokeTool(session, 'get_value_of_information', {});
const voiData = voi.data as Record<string, unknown>;
console.log('VALUE_OF_INFORMATION', JSON.stringify({
  code: voi.code,
  summary: voiData['summary'],
  calibration: voiData['forecastCalibration'],
  pricingKeys: voiData['pricing'] ? Object.keys(voiData['pricing'] as object) : null,
}, null, 2));
