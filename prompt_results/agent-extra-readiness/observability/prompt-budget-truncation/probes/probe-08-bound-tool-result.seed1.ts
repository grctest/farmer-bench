/**
 * Seed-1 probe: does boundToolResultData keep decision-critical alerts and
 * deadlines when an oversized read exceeds the 512 KiB cap, and what happens
 * when the critical slice itself exceeds the 1,200-char preview reservation?
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-08-bound-tool-result.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { boundToolResultData } from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const bulk = Array.from({ length: 7000 }, (_, index) => ({
  id: `bulk-${index}`,
  payload: 'x'.repeat(80),
}));

function build(alertCount: number, deadlineCount: number, messageChars = 20) {
  const alerts = Array.from({ length: alertCount }, (_, index) => ({
    id: `alert-${index}`,
    severity: index < 2 ? 'high' : 'medium',
    message: `alert ${index}: ${'m'.repeat(messageChars)}`,
    ...(index < 2 ? { enablingTool: 'repair_machine' } : {}),
  }));
  const deadlines = Array.from({ length: deadlineCount }, (_, index) => ({
    id: `deadline-${index}`,
    daysUntil: index,
    dueDay: 260 + index,
    enablingTool: 'file_report',
  }));
  const bounded: any = boundToolResultData({
    alerts,
    deadlines,
    bulk,
  });
  const cr = bounded?.critical ?? {};
  const preview: string = bounded?.preview ?? '';
  const newline = preview.indexOf('\n');
  return {
    rawChars: JSON.stringify({ alerts, deadlines, bulk }).length,
    truncated: bounded?.truncated === true,
    bytes: bounded?.bytes,
    critical: {
      alertsKept: cr.alerts?.length ?? 0,
      alertsDropped: cr.alertsDropped ?? 0,
      deadlinesKept: cr.deadlines?.length ?? 0,
      deadlinesDropped: cr.deadlinesDropped ?? 0,
    },
    preview: {
      chars: preview.length,
      startsWithCritical: preview.startsWith('CRITICAL:'),
      criticalHeader: preview.slice(0, 220).replace(/\n/g, ' '),
      criticalJsonParseable: (() => {
        if (newline < 0) return false;
        try {
          JSON.parse(preview.slice('CRITICAL: '.length, newline));
          return true;
        } catch {
          return false;
        }
      })(),
    },
  };
}

console.log(
  JSON.stringify(
    {
      seed,
      smallCriticalSlice: build(2, 2),
      largeCriticalSlice: build(10, 10),
      hugeCriticalSlice: build(10, 10, 300),
      boundToolResultDataDefined:
        typeof boundToolResultData === 'function' &&
        typeof (session as any) === 'object',
    },
    null,
    2,
  ),
);
