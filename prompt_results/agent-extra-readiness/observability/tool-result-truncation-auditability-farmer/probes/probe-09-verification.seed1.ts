/**
 * Seed-1 probe (post-fix verification of the truncation-auditability
 * findings): shared-reference sizing, live over-cap bounding, the model-facing
 * structured bound, orientation disclosure, critical-slice coverage and the
 * transcript digest.
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-09-verification.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  appendBatchResults,
  createProviderConversation,
} from '../../../../../src/farmbench/providers/conversation.ts';
import {
  buildDayPrompt,
  providerToolsForSession,
} from '../../../../../src/farmbench/providers/session.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  boundToolResultData,
  estimateJsonBytes,
} from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';
import {
  MAX_TOOL_RESULT_BYTES,
  MAX_TOOL_RESULT_PREVIEW_CHARS,
} from '../../../../../src/farmbench/runner/limits.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const natural: any = await invokeTool(session, 'get_observation', {});
const naturalData = natural.data;
const shared = { id: 'shared', values: [1, 2, 3] };
const dagEstimate = estimateJsonBytes({ left: shared, right: shared });

const prompt = buildDayPrompt(session, 0);
const observationSchema = providerToolsForSession(session).find(
  (tool) => tool.name === 'get_observation',
);

const conversation = createProviderConversation(1);
appendBatchResults(
  conversation.messages,
  [{ name: 'get_observation' }],
  [natural],
  [],
  false,
);
const message = conversation.messages[0]?.content ?? '';
const alertIds: string[] = (naturalData?.alerts ?? []).map(
  (alert: any) => alert.id,
);
const deadlineIds: string[] = (naturalData?.deadlines ?? []).map(
  (deadline: any) => deadline.id,
);

const boundedNatural = boundToolResultData({
  ...JSON.parse(JSON.stringify(naturalData)),
  bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096),
}) as Record<string, any>;
const workOrderCritical = boundToolResultData({
  day: 10,
  workOrders: [
    { id: 'wo-paused', status: 'paused_operator', dueDay: 40 },
    { id: 'wo-far', status: 'queued', dueDay: 90 },
  ],
  notices: [{ id: 'n-1' }],
  bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096),
}) as Record<string, any>;

// Live over-cap read through the public entry point with a valid farm shape.
const baseField = run.state.fields[0];
if (baseField === undefined) throw new Error('seed-1 farm has no field');
const clonedFields = Array.from({ length: 200 }, (_, index) => {
  const id = `F-${String(index).padStart(4, '0')}`;
  const copy = structuredClone(baseField) as {
    id: string;
    gridRef?: { fieldId: string };
  };
  copy.id = id;
  if (copy.gridRef !== undefined) copy.gridRef.fieldId = id;
  return copy;
});
(run as unknown as { state: typeof run.state }).state = {
  ...run.state,
  fields: clonedFields as typeof run.state.fields,
};
const overcapSession = createSession(run);
let overcap: Record<string, unknown>;
try {
  const result: any = await invokeTool(overcapSession, 'get_observation', {});
  const data = result.data ?? {};
  overcap = {
    threw: false,
    ok: result.ok,
    truncated: data.truncated === true,
    bytes: data.bytes ?? null,
    limit: data.limit ?? null,
    digest: typeof data.digest === 'string' ? data.digest.length : null,
    criticalKeys: data.critical ? Object.keys(data.critical) : null,
    previewChars: typeof data.preview === 'string' ? data.preview.length : null,
    transcriptResultDigest:
      overcapSession.transcript.at(-1)?.resultDigest ?? null,
    transcriptResultLimit:
      overcapSession.transcript.at(-1)?.resultLimit ?? null,
  };
} catch (error) {
  overcap = {
    threw: true,
    error: error instanceof Error ? error.message : String(error),
  };
}

console.log(
  JSON.stringify(
    {
      seed,
      estimator: {
        sharedReferenceDag: dagEstimate,
        naturalObservation: estimateJsonBytes(naturalData),
        naturalBytes: Buffer.byteLength(JSON.stringify(naturalData), 'utf8'),
      },
      naturalModelMessage: {
        chars: message.length,
        cap: MAX_TOOL_RESULT_PREVIEW_CHARS,
        visibleAlertIds: alertIds.filter((id) => message.includes(id)),
        visibleDeadlineIds: deadlineIds.filter((id) => message.includes(id)),
        totalAlerts: alertIds.length,
        totalDeadlines: deadlineIds.length,
        hasDigestField: message.includes('"digest"'),
        hasCriticalField: message.includes('"critical"'),
        hasTruncatedField: message.includes('"truncated"'),
      },
      orientation: {
        promptMentionsCap: prompt.prompt.includes('524288'),
        promptMentionsEnvelope: prompt.prompt.includes(
          '{truncated, bytes, limit, digest, critical, preview}',
        ),
        schemaMentionsTruncation: JSON.stringify(observationSchema).includes(
          'truncated',
        ),
      },
      criticalCoverage: {
        naturalHasHerdCare: boundedNatural['critical']?.herdCare !== undefined,
        naturalAlertsOmitted: boundedNatural['critical']?.alertsOmitted ?? 0,
        workOrders: (workOrderCritical['critical']?.workOrders ?? []).map(
          (order: any) => order.id,
        ),
        workOrdersOmitted:
          workOrderCritical['critical']?.workOrdersOmitted ?? null,
        noticesOmitted: workOrderCritical['critical']?.noticesOmitted ?? null,
      },
      liveOvercap: overcap,
    },
    null,
    2,
  ),
);
