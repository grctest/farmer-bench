/**
 * Probe: alert fidelity and dependent-view consistency. Uses the fixed seed 1
 * farm for the default display, plus a deterministic seed that omits F-001
 * and H-001 at the 'missing' level to test whether other views still refer to
 * omitted records.
 *
 * Run: bun probe-05-alerts-and-dependent-views.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/prompt.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { applyObservability, OBSERVABILITY_LEVELS } from '../../../../../src/farmbench/runner/observability.ts';

function keysMentioning(obj: Record<string, unknown>, needle: string): string[] {
  return Object.keys(obj).filter((key) => JSON.stringify(obj[key] ?? null).includes(needle));
}

const seed = '1';
const run = await createRun({ seed });
const raw = buildObservation(run.state, { seed: run.seed });

const alertSummary: Record<string, unknown> = {};
for (const level of OBSERVABILITY_LEVELS) {
  const view = applyObservability(raw, { level, seed: run.seed });
  const session = createSession(run, undefined, undefined, { observability: level });
  const built = buildDayPrompt(session, 0);
  alertSummary[level] = {
    alertIds: view.alerts.map((a) => a.id),
    addedIds: view.alerts
      .map((a) => a.id)
      .filter((id) => !raw.alerts.some((a) => a.id === id)),
    removedIds: raw.alerts
      .map((a) => a.id)
      .filter((id) => !view.alerts.some((a) => a.id === id)),
    containsFidelityLabelInAlert: JSON.stringify(view.alerts).includes('reportKey') ||
      JSON.stringify(view.alerts).includes('observability:'),
    unobservableCriticalAlerts: built.window.unobservableCriticalAlerts ?? [],
    windowObservability: built.window.observability,
  };
}

// Deterministic seed where the 20% 'missing' draw drops both F-001 and H-001.
let omitSeed: string | null = null;
for (let i = 0; i < 500; i += 1) {
  const candidate = `probe-seed-${i}`;
  const view = applyObservability(raw, { level: 'missing', seed: candidate });
  if (view.fields.length === 0 && view.herds.length === 0) {
    omitSeed = candidate;
    break;
  }
}
const omitRun = omitSeed === null ? null : await createRun({ seed: omitSeed });
const omitRaw = omitRun === null ? null : buildObservation(omitRun.state, { seed: omitRun.seed });
const omitView = omitRaw === null || omitSeed === null ? null : applyObservability(omitRaw, { level: 'missing', seed: omitSeed });
const omitKeys = omitView === null
  ? null
  : {
      omittedSeed: omitSeed,
      fieldsShown: omitView.fields.map((f) => f.id),
      herdsShown: omitView.herds.map((h) => h.id),
      stillMentioningF001: keysMentioning(omitView as unknown as Record<string, unknown>, 'F-001'),
      stillMentioningH001: keysMentioning(omitView as unknown as Record<string, unknown>, 'H-001'),
      alertsStillMentioningH001: omitView.alerts.filter((a) => JSON.stringify(a).includes('H-001')).map((a) => a.id),
    };

console.log(JSON.stringify({ seed, alerts: alertSummary, dependentViews: omitKeys }, null, 2));
