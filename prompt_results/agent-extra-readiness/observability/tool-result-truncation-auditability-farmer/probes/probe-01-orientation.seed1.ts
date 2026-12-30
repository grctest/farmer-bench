/**
 * Seed-1 probe (stage 1 / orientation): does the agent see the result-size
 * limit and the fact that a read was bounded before it relies on the data?
 * Inspects the built day prompt, the get_observation tool schema, and the
 * bounded envelope marker itself.
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-01-orientation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/prompt.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  boundToolResultData,
  estimateJsonBytes,
} from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';
import {
  MAX_CRITICAL_RESULT_PREVIEW_CHARS,
  MAX_TOOL_RESULT_BYTES,
  MAX_TOOL_RESULT_PREVIEW_CHARS,
} from '../../../../../src/farmbench/runner/limits.ts';
import {
  exportToolSchemas,
  findTool,
  providerVisibleTools,
} from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const { prompt, window } = buildDayPrompt(session, 0, 12_000);
const lowered = prompt.toLowerCase();
const schema = exportToolSchemas().find(
  (entry) => entry.name === 'get_observation',
);
const schemaText = JSON.stringify(schema ?? {}).toLowerCase();
const tool = findTool('get_observation');
const visible = providerVisibleTools().some(
  (entry) => entry.name === 'get_observation',
);

const markers = (text: string) => ({
  hasTruncated: text.includes('truncated'),
  hasByteLimit: /\b(bytes|byte|limit|max)\b/.test(text),
  hasExplicitCap: text.includes(String(MAX_TOOL_RESULT_BYTES)),
  hasDigest: text.includes('digest'),
  hasPreview: text.includes('preview'),
});

const observation: any = await invokeTool(session, 'get_observation', {});
const naturalEstimate = estimateJsonBytes(observation.data);
const naturalBytes = Buffer.byteLength(JSON.stringify(observation.data), 'utf8');

const cleaned = JSON.parse(JSON.stringify(observation.data));
let forced: Record<string, unknown> | null = null;
let forcedError: string | null = null;
try {
  forced = boundToolResultData({
    ...cleaned,
    // Force serialization above the published 512 KiB cap.
    bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096),
  }) as Record<string, unknown>;
} catch (error) {
  forcedError = error instanceof Error ? error.message : String(error);
}

console.log(
  JSON.stringify(
    {
      seed,
      limits: {
        MAX_TOOL_RESULT_BYTES,
        MAX_TOOL_RESULT_PREVIEW_CHARS,
        MAX_CRITICAL_RESULT_PREVIEW_CHARS,
      },
      prompt: {
        chars: prompt.length,
        window: {
          maxObservationChars: window.maxObservationChars,
          maxPromptChars: window.maxPromptChars,
          truncated: window.truncated ?? false,
        },
        ...markers(lowered),
      },
      toolSchema: {
        registered: tool !== undefined,
        providerVisible: visible,
        description: tool?.description ?? null,
        declaredInputKeys: Object.keys(
          (schema?.inputSchema as { properties?: Record<string, unknown> } | undefined)
            ?.properties ?? {},
        ).sort(),
        ...markers(schemaText),
      },
      naturalRead: {
        dataBytes: naturalBytes,
        estimate: naturalEstimate,
        bounded: (observation.data as any)?.truncated === true,
      },
      forcedBoundEnvelope: {
        error: forcedError,
        keys: forced === null ? [] : Object.keys(forced).sort(),
        truncated: forced?.['truncated'],
        bytes: forced?.['bytes'],
        limit: forced?.['limit'],
        hasDigest: typeof forced?.['digest'] === 'string',
        hasCritical: forced?.['critical'] !== undefined,
        previewChars: String(forced?.['preview'] ?? '').length,
      },
    },
    null,
    2,
  ),
);