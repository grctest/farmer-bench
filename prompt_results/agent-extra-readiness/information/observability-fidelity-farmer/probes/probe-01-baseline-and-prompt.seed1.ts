/**
 * Seed-1 probe: canonical baseline, buildObservation, and prompt-view
 * fidelity. Shows that applyObservability transforms only the returned view
 * and that the prompt carries the fidelity metadata while canonical state
 * hashes stay identical.
 *
 * Run: bun probe-01-baseline-and-prompt.seed1.ts
 */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/prompt.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyObservability,
  OBSERVABILITY_LEVELS,
  type ObservabilityLevel,
} from '../../../../../src/farmbench/runner/observability.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';

const seed = '1';
const run = await createRun({ seed });
const baseline = snapshot(run);
const raw = buildObservation(run.state, { seed: run.seed });
const rawJson = JSON.stringify(raw);

const levels: Record<string, unknown> = {};
for (const level of OBSERVABILITY_LEVELS) {
  const view = applyObservability(raw, { level, seed });
  const fromSession = createSession(run, undefined, undefined, {
    observability: level as ObservabilityLevel,
  });
  const built = buildDayPrompt(fromSession, 0);
  levels[level] = {
    field0SoilWater: view.fields[0]?.soilWaterMm ?? null,
    alertCount: view.alerts.length,
    observabilityMeta: view.observability ?? null,
    reportKeyLength: view.observability?.reportKey?.length ?? null,
    notes: view.observability?.notes ?? [],
    determinism: JSON.stringify(view) === JSON.stringify(applyObservability(raw, { level, seed })),
    promptChars: built.prompt.length,
    promptHash: canonicalHash(built.prompt),
    promptMentionsLevel: built.prompt.includes(`"level":"${level}"`),
    promptMentionsReportKey: built.prompt.includes('"reportKey"'),
    windowObservability: built.window.observability,
    windowUnobservableCriticalAlerts: built.window.unobservableCriticalAlerts ?? [],
    stateHashAfterPrompt: snapshot(fromSession.run).stateHash,
  };
}

console.log(
  JSON.stringify(
    {
      seed,
      baselineStateHash: baseline.stateHash,
      baselineNavCents: baseline.navCents,
      rawObservationUnchanged: JSON.stringify(raw) === rawJson,
      fullReturnsSameObject: applyObservability(raw, { level: 'full' }) === raw,
      baselineObservation: {
        fields: raw.fields.length,
        herds: raw.herds.length,
        alerts: raw.alerts.length,
        deadlines: raw.deadlines.length,
        notices: raw.notices.length,
        tick: raw.tick,
      },
      levels,
      stateHashAfterAllPrompts: snapshot(run).stateHash,
    },
    null,
    2,
  ),
);
