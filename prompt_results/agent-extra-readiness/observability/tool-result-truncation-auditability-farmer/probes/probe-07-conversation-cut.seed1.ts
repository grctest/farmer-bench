/**
 * Seed-1 probe (model-facing cut): after `boundToolResultData` produces the
 * auditable digest/preview envelope, `conversation.ts#toolResultContent`
 * re-serializes the whole envelope and cuts it to 2,000 chars. Checks whether
 * the digest and the critical block actually reach the agent intact.
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-07-conversation-cut.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { appendBatchResults, createProviderConversation } from '../../../../../src/farmbench/providers/conversation.ts';
import { boundToolResultData } from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';
import { MAX_TOOL_RESULT_BYTES, MAX_TOOL_RESULT_PREVIEW_CHARS } from '../../../../../src/farmbench/runner/limits.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
void run;

const alerts = Array.from({ length: 8 }, (_, index) => ({
  id: `alert-${index}`,
  severity: 'critical',
  message: `critical alert ${index} ${'m'.repeat(120)}`,
  enablingTool: 'repair_machine',
  deadlineDay: 5 + index,
}));
const deadlines = Array.from({ length: 8 }, (_, index) => ({
  id: `deadline-${index}`,
  dueDay: 5 + index,
  daysUntil: index,
  enablingTool: 'get_upcoming_obligations',
}));

const bounded = boundToolResultData({
  alerts,
  deadlines,
  bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096),
}) as Record<string, unknown>;

const envelope = {
  status: 'ok',
  ok: true,
  code: 'OK',
  stateHash: '0'.repeat(64),
  navCents: 1,
  roundsUsed: 1,
  roundsLeft: 9,
  phaseClosing: false,
  availableTools: [],
  data: bounded,
} as never;

const conversation = createProviderConversation(1);
appendBatchResults(
  conversation.messages,
  [{ name: 'get_observation' }],
  [envelope],
  [],
  false,
);
const message = conversation.messages[0]?.content ?? '';

console.log(
  JSON.stringify(
    {
      seed,
      boundedPreviewChars: String(bounded['preview'] ?? '').length,
      conversationMessageChars: message.length,
      containsDigest: message.includes(String(bounded['digest'])),
      containsCriticalHeader: message.includes('CRITICAL:'),
      containsEnablingTool: message.includes('repair_machine'),
      containsAllCriticalAlertIds: alerts.every((alert) =>
        message.includes(alert.id),
      ),
      containsTruncatedMarker: message.includes('…[truncated]'),
      endsWith: message.slice(-80),
      previewCutMidToken:
        message.includes('"preview":"CRITICAL:') &&
        !message.includes('"deadlines"') &&
        message.endsWith('…[truncated]'),
      conversationCap: MAX_TOOL_RESULT_PREVIEW_CHARS,
    },
    null,
    2,
  ),
);