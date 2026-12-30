/**
 * Seed-1 probe (stage 3 / digest and preview): does a bounded tool result
 * carry truncated/bytes/limit/digest/critical/preview, does the digest match
 * the original payload, and can the agent or an auditor verify it afterwards?
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-03-digest-preview.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { boundToolResultData } from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';
import {
  MAX_TOOL_RESULT_BYTES,
  MAX_TOOL_RESULT_PREVIEW_CHARS,
} from '../../../../../src/farmbench/runner/limits.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const observation: any = await invokeTool(session, 'get_observation', {});
const original = {
  ...JSON.parse(JSON.stringify(observation.data)),
  bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 8_192),
};

const bounded = boundToolResultData(original) as Record<string, unknown>;
const preview = String(bounded['preview'] ?? '');
const expectedDigest = canonicalHash(original);
const recomputedAfterJsonRoundTrip = canonicalHash(
  JSON.parse(JSON.stringify(original)),
);
const bytes = Buffer.byteLength(JSON.stringify(original), 'utf8');

let undefinedValueError: string | null = null;
try {
  boundToolResultData({
    ...observation.data,
    optional: undefined,
    bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 8_192),
  });
} catch (error) {
  undefinedValueError = error instanceof Error ? error.message : String(error);
}

const transcriptEntries = session.transcript;
const transcriptHasDigest = transcriptEntries.some((entry) =>
  JSON.stringify(entry).includes(String(bounded['digest'])),
);
const idempotencyValues = [...session.idempotency.values()];
const idempotencyStoresUnbounded = idempotencyValues.some(
  (envelope) =>
    typeof envelope.data === 'object' &&
    envelope.data !== null &&
    'bulk' in (envelope.data as Record<string, unknown>),
);

console.log(
  JSON.stringify(
    {
      seed,
      boundedKeys: Object.keys(bounded).sort(),
      fields: {
        truncated: bounded['truncated'],
        bytes: bounded['bytes'],
        limit: bounded['limit'],
        digest: bounded['digest'],
        digestLength: String(bounded['digest'] ?? '').length,
        hasCritical: bounded['critical'] !== undefined,
        previewChars: preview.length,
        previewStartsWithCritical: preview.startsWith('CRITICAL:'),
      },
      verification: {
        actualJsonBytes: bytes,
        bytesMatchesSerialization: bounded['bytes'] === bytes,
        digestMatchesOriginal: bounded['digest'] === expectedDigest,
        digestMatchesJsonRoundTrip:
          bounded['digest'] === recomputedAfterJsonRoundTrip,
        digestIsRecomputableFromBoundedPayload: false,
        originalRecoverableFromTranscript: transcriptHasDigest,
        originalRetainedInIdempotencyCache: idempotencyStoresUnbounded,
      },
      previewTailIsRawSlice:
        preview.length >= MAX_TOOL_RESULT_PREVIEW_CHARS &&
        preview.indexOf('{"yearIndex"') !== -1,
      undefinedValueThrowsInDigest: undefinedValueError,
    },
    null,
    2,
  ),
);