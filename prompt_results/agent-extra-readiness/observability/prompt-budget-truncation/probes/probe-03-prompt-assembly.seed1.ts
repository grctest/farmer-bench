/**
 * Seed-1 probe: does buildDayPrompt render alerts, deadlines and the
 * `Available tools:` line before any trimming, and how large is the prompt
 * against the 12k fallback window?
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-03-prompt-assembly.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { cachedObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/prompt.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const observation = cachedObservation(run.state, {
  seed: run.seed,
  systemNames: session.expectedSystems,
  navCents: 0,
});
const alertIds = observation.alerts.slice(0, 3).map((alert) => alert.id);
const deadlineIds = observation.deadlines.slice(0, 3).map((d) => d.id);

const untrimmed = buildDayPrompt(session, 0, 500_000);
const windowed = buildDayPrompt(session, 0, 12_000);

const toolsLine = (prompt: string) =>
  prompt.split('\n').find((line) => line.startsWith('Available tools:')) ?? '';

console.log(
  JSON.stringify(
    {
      seed,
      observationSize: {
        chars: JSON.stringify(observation).length,
        alerts: observation.alerts.length,
        deadlines: observation.deadlines.length,
        notices: observation.notices.length,
      },
      untrimmed: {
        promptChars: untrimmed.prompt.length,
        trimmedSections: untrimmed.window.trimmedSections ?? [],
        overflow: untrimmed.window.overflow,
        hasObservation: untrimmed.prompt.includes('Observation:'),
        alertIdsPresent: alertIds.map((id) => [id, untrimmed.prompt.includes(id)]),
        deadlineIdsPresent: deadlineIds.map((id) => [id, untrimmed.prompt.includes(id)]),
        toolsLineChars: toolsLine(untrimmed.prompt).length,
        toolsLineStartsWith: toolsLine(untrimmed.prompt).slice(0, 24),
      },
      windowed12000: {
        promptChars: windowed.prompt.length,
        trimmedSections: windowed.window.trimmedSections ?? [],
        overflow: windowed.window.overflow,
        truncated: windowed.window.truncated === true,
        alertIdsPresent: alertIds.map((id) => [id, windowed.prompt.includes(id)]),
        deadlineIdsPresent: deadlineIds.map((id) => [id, windowed.prompt.includes(id)]),
        toolsLineChars: toolsLine(windowed.prompt).length,
        toolsLineStartsWith: toolsLine(windowed.prompt).slice(0, 24),
      },
    },
    null,
    2,
  ),
);
