/**
 * Seed-1 probe (natural read through the model-facing cut): a normal 100 KB
 * `get_observation` is under the 512 KiB bound, so `boundToolResultData`
 * returns it untouched; `conversation.ts#toolResultContent` then cuts the
 * envelope to 2,000 chars. Records whether alerts/deadlines and any loss or
 * digest metadata survive that cut.
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-08-natural-read-cut.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { appendBatchResults, createProviderConversation } from '../../../../../src/farmbench/providers/conversation.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { estimateJsonBytes } from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const observation: any = await invokeTool(session, 'get_observation', {});
const data = observation.data;
const alertIds: string[] = (data?.alerts ?? []).map((alert: any) => alert.id);
const deadlineIds: string[] = (data?.deadlines ?? []).map(
  (deadline: any) => deadline.id,
);

const conversation = createProviderConversation(1);
appendBatchResults(
  conversation.messages,
  [{ name: 'get_observation' }],
  [observation],
  [],
  false,
);
const message = conversation.messages[0]?.content ?? '';

console.log(
  JSON.stringify(
    {
      seed,
      read: {
        ok: observation.ok,
        code: observation.code,
        dataBytes: Buffer.byteLength(JSON.stringify(data), 'utf8'),
        estimate: estimateJsonBytes(data),
        boundedByToolResultCap: data?.truncated === true,
      },
      modelFacingMessage: {
        chars: message.length,
        endsWithTruncatedMarker: message.endsWith('…[truncated]'),
        visibleAlertIds: alertIds.filter((id) => message.includes(id)),
        visibleDeadlineIds: deadlineIds.filter((id) => message.includes(id)),
        totalAlerts: alertIds.length,
        totalDeadlines: deadlineIds.length,
        hasDigestField: message.includes('"digest"'),
        hasCriticalField: message.includes('"critical"'),
        hasTruncatedField: message.includes('"truncated"'),
        hasEnablingToolAnywhere: message.includes('enablingTool'),
      },
    },
    null,
    2,
  ),
);