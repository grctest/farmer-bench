/**
 * Seed-1 probe (stage 4 / critical survival): do critical alerts, deadlines
 * and enabling tools survive truncation, and is the loss flagged? Also checks
 * which observation slices are outside the critical extractor.
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-04-critical-survival.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { boundToolResultData } from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';
import { MAX_TOOL_RESULT_BYTES } from '../../../../../src/farmbench/runner/limits.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const observation: any = await invokeTool(session, 'get_observation', {});
const alerts: any[] = observation.data?.alerts ?? [];
const deadlines: any[] = observation.data?.deadlines ?? [];
const wakeWorthy = alerts.filter(
  (alert) => alert.severity === 'high' || alert.severity === 'critical',
);

const natural = boundToolResultData({
  ...JSON.parse(JSON.stringify(observation.data)),
  bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096),
}) as Record<string, unknown>;
const naturalCritical = (natural['critical'] ?? {}) as Record<string, any>;

const syntheticAlerts = Array.from({ length: 10 }, (_, index) => ({
  id: `alert-${index}`,
  severity: index < 2 ? 'critical' : index < 8 ? 'high' : 'medium',
  message: `alert ${index}`,
  enablingTool: 'repair_machine',
  deadlineDay: 10 + index,
}));
const syntheticDeadlines = Array.from({ length: 10 }, (_, index) => ({
  id: `deadline-${index}`,
  dueDay: 10 + index,
  daysUntil: index,
  enablingTool: 'get_upcoming_obligations',
}));
const synthetic = boundToolResultData({
  alerts: syntheticAlerts,
  deadlines: syntheticDeadlines,
  bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096),
}) as Record<string, any>;

const deltaShape = boundToolResultData({
  changes: {
    alerts: syntheticAlerts,
    deadlines: syntheticDeadlines,
  },
  bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096),
}) as Record<string, any>;

const hugeAlerts = Array.from({ length: 8 }, (_, index) => ({
  id: `huge-alert-${index}`,
  severity: 'critical',
  message: `critical ${index} ${'m'.repeat(300)}`,
  enablingTool: 'repair_machine',
  deadlineDay: 20 + index,
}));
const hugeCritical = boundToolResultData({
  alerts: hugeAlerts,
  bulk: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 4_096),
}) as Record<string, any>;
const hugePreview = String(hugeCritical['preview'] ?? '');
const hugeCriticalLine = hugePreview.split('\n')[0] ?? '';

const observationKeys = Object.keys(observation.data ?? {});
const criticalSourceKeys = ['alerts', 'deadlines', 'cashFlow', 'herdCare'];
const excludedKeys = observationKeys.filter(
  (key) => !criticalSourceKeys.includes(key),
);

console.log(
  JSON.stringify(
    {
      seed,
      naturalObservation: {
        alertCount: alerts.length,
        wakeWorthyAlerts: wakeWorthy.length,
        wakeWorthyIds: wakeWorthy.map((alert) => alert.id),
        deadlineCount: deadlines.length,
        deadlineIds: deadlines.map((deadline) => deadline.id),
        criticalKeys: Object.keys(naturalCritical),
        criticalAlertsKept: naturalCritical.alerts?.length ?? 0,
        criticalAlertsDropped: naturalCritical.alertsDropped ?? 0,
        criticalDeadlinesKept: naturalCritical.deadlines?.length ?? 0,
        criticalDeadlinesDropped: naturalCritical.deadlinesDropped ?? 0,
        criticalHasCashFlow: naturalCritical.cashFlow !== undefined,
        criticalHasHerdCare: naturalCritical.herdCare !== undefined,
      },
      dropAccounting: {
        alertsKept: synthetic['critical']?.alerts?.length ?? 0,
        alertsDropped: synthetic['critical']?.alertsDropped ?? 0,
        droppedAlertIds: synthetic['critical']?.droppedAlertIds ?? [],
        deadlinesKept: synthetic['critical']?.deadlines?.length ?? 0,
        deadlinesDropped: synthetic['critical']?.deadlinesDropped ?? 0,
        droppedDeadlineIds: synthetic['critical']?.droppedDeadlineIds ?? [],
        enablingToolOnFirstAlert:
          synthetic['critical']?.alerts?.[0]?.enablingTool ?? null,
        previewHasEnablingTool: String(synthetic['preview'] ?? '').includes(
          'repair_machine',
        ),
      },
      deltaShape: {
        criticalAlertsKept: deltaShape['critical']?.alerts?.length ?? 0,
        criticalDeadlinesKept: deltaShape['critical']?.deadlines?.length ?? 0,
      },
      hugeCriticalPreview: {
        criticalLineChars: hugeCriticalLine.length,
        startsWithSummaryMarker:
          hugeCriticalLine.includes('{"truncated":true'),
        summaryMode: hugeCriticalLine.includes('item(s)'),
        criticalLineHasAlertId: hugeCriticalLine.includes('huge-alert-0'),
        topLevelCriticalStillHasIds:
          (hugeCritical['critical']?.alerts?.length ?? 0) === 8,
      },
      criticalCoverage: {
        observationKeys,
        includedSlices: criticalSourceKeys,
        excludedSlices: excludedKeys,
        noticesIncludedInCritical: false,
        workOrdersIncludedInCritical: false,
      },
    },
    null,
    2,
  ),
);