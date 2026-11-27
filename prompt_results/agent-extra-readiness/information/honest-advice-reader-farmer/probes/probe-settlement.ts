/** Fixed-seed --seed 1 settlement probe: does a full year disclose advice truth via notices/alerts? */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

let adviceValue: number | null = null;
let adviceError: number | null = null;
let adviceTruth: number | null = null;
const noticeTexts = new Set<string>();
const alertTexts = new Set<string>();
let phasesAdvanced = 0;
let observationCalls = 0;
let adviceCalls = 0;

function collect(node: unknown, sink: Set<string>) {
  if (node === null || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collect(item, sink);
    return;
  }
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (typeof value === 'string') sink.add(`${key}=${value}`);
    else collect(value, sink);
  }
}

for (let tick = 0; tick < 1460; tick += 1) {
  if (tick % 200 === 0) {
    const advice = await invokeTool(session, 'get_advice', {
      source: 'neighbour_coffee',
      topic: 'price',
    });
    if (advice.ok) {
      adviceCalls += 1;
      const obs = (advice.data as Record<string, unknown>)['observation'] as
        | Record<string, number>
        | undefined;
      if (obs !== undefined && adviceValue === null) {
        adviceValue = obs['value'];
        adviceError = obs['error'];
      }
    }
    const obs = await invokeTool(session, 'get_observation', {});
    if (obs.ok) {
      observationCalls += 1;
      const data = obs.data as Record<string, unknown>;
      collect(data['notices'] ?? [], noticeTexts);
      collect(data['alerts'] ?? [], alertTexts);
    }
  }
  const reflection = (session as unknown as { reflectionPhase?: boolean })
    .reflectionPhase;
  const res = await invokeTool(session, reflection ? 'end_day' : 'end_phase', {});
  if (!res.ok) break;
  phasesAdvanced += 1;
}

const finalObservation = await invokeTool(session, 'get_observation', {});
if (finalObservation.ok) {
  const data = finalObservation.data as Record<string, unknown>;
  collect(data['notices'] ?? [], noticeTexts);
  collect(data['alerts'] ?? [], alertTexts);
}

const needles = [adviceValue, adviceError].filter(
  (n): n is number => n !== null,
);
function leaksFrom(texts: Set<string>) {
  const hits: string[] = [];
  for (const text of texts) {
    for (const needle of needles) {
      if (text.includes(String(needle))) hits.push(`${needle} in ${text}`);
    }
  }
  return hits;
}

console.log(
  JSON.stringify(
    {
      seed: '1',
      phasesAdvanced,
      truthBits: {
        adviceCalls,
        observationCalls,
        firstPublishedValue: adviceValue,
        firstPublishedError: adviceError,
      },
      noticeCount: noticeTexts.size,
      alertCount: alertTexts.size,
      noticeLeakHits: leaksFrom(noticeTexts),
      alertLeakHits: leaksFrom(alertTexts),
      finalClock: session.run.state.clock,
    },
    null,
    2,
  ),
);
