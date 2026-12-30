/**
 * Seed-1 probe (stage 2 / conservative sizing): does estimateJsonBytes
 * over-count every value shape so an under-cap estimate guarantees an
 * under-cap serialized payload, and does a shared-reference (DAG) payload
 * falsely trip the `limit + 1` path?
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-02-conservative-sizing.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  boundToolResultData,
  estimateJsonBytes,
} from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';
import { MAX_TOOL_RESULT_BYTES } from '../../../../../src/farmbench/runner/limits.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const shared = { id: 'shared', value: 1 };
const cyclic: Record<string, unknown> = { id: 'cycle' };
cyclic['self'] = cyclic;
const withUndefined = { keep: 1, dropped: undefined };

const cases: Record<string, unknown> = {
  emptyObject: {},
  emptyArray: [],
  smallNested: { a: [1, 2, { b: true, c: null }] },
  multiByteUnicode: { label: 'é雪🚜', number: -1.7976931348623157e308 },
  jsonEscapes: { text: 'quote " backslash \\ newline \n tab \t' },
  nonFiniteNumbers: { a: Number.NaN, b: Number.POSITIVE_INFINITY },
  sharedReferenceDag: { left: shared, right: shared },
  cycle: cyclic,
  bigint: { n: 1n },
  withUndefinedValue: withUndefined,
};

const suite = Object.fromEntries(
  Object.entries(cases).map(([name, value]) => {
    let actual: number | null = null;
    let jsonError: string | null = null;
    try {
      actual = Buffer.byteLength(JSON.stringify(value), 'utf8');
    } catch (error) {
      jsonError = error instanceof Error ? error.message : String(error);
    }
    const estimate = estimateJsonBytes(value);
    return [
      name,
      {
        estimate,
        actualJsonBytes: actual,
        conservativeWhenSerializable:
          actual === null ? null : estimate >= actual,
        jsonError,
      },
    ];
  }),
);

const observation: any = await invokeTool(session, 'get_observation', {});
const naturalBytes = Buffer.byteLength(JSON.stringify(observation.data), 'utf8');
const naturalEstimate = estimateJsonBytes(observation.data);
const naturalBound = boundToolResultData(observation.data) as Record<string, unknown>;

const cleaned = JSON.parse(JSON.stringify(observation.data));
const overCap = boundToolResultData({
  ...cleaned,
  filler: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 100),
}) as Record<string, unknown>;

console.log(
  JSON.stringify(
    {
      seed,
      limit: MAX_TOOL_RESULT_BYTES,
      suite,
      naturalObservation: {
        actualJsonBytes: naturalBytes,
        estimate: naturalEstimate,
        estimateExceedsLimit: naturalEstimate > MAX_TOOL_RESULT_BYTES,
        returnedTruncated: naturalBound['truncated'] === true,
        note:
          naturalEstimate > MAX_TOOL_RESULT_BYTES && naturalBytes <= MAX_TOOL_RESULT_BYTES
            ? 'estimate tripped limit+1 on a shared-reference DAG while the serialized payload stayed under the cap'
            : 'estimate and serialization agree',
      },
      forcedOverCap: {
        truncated: overCap['truncated'] === true,
        bytes: overCap['bytes'],
        limit: overCap['limit'],
      },
    },
    null,
    2,
  ),
);