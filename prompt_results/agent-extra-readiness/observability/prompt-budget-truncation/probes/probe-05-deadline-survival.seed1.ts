/**
 * Seed-1 probe: does the final floor-cut prompt still carry the approaching
 * deadline? Compares day 1 (few deadlines) with injected late-season day 260
 * (23 deadlines, 19 of them overdue).
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-05-deadline-survival.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { cachedObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/prompt.ts';

const seed = '1';
const catalog = await loadCatalogBundle();

async function inspectDay(day: number) {
  const run = await createRun({ seed, catalog });
  const session = createSession(run) as any;
  const state = {
    ...session.run.state,
    clock: {
      ...session.run.state.clock,
      day,
      yearIndex: 0,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    },
  };
  session.run = { ...session.run, state };
  const observation: any = cachedObservation(state, {
    seed: session.run.seed,
    systemNames: session.expectedSystems,
    navCents: 0,
  });
  const { prompt, window } = buildDayPrompt(session, 0, 12_000, undefined, [], {
    minPromptChars: 4_000,
  });
  const approaching = observation.deadlines.find((d: any) => d.daysUntil >= 0);
  const toolLine =
    prompt.split('\n').find((line) => line.startsWith('Available tools:')) ?? '';
  return {
    day,
    deadlineCount: observation.deadlines.length,
    approaching: approaching
      ? {
          id: approaching.id,
          daysUntil: approaching.daysUntil,
          dueDay: approaching.dueDay,
          enablingTool: approaching.enablingTool,
          inPrompt: prompt.includes(approaching.id),
          enablingToolInToolLine:
            approaching.enablingTool !== undefined &&
            toolLine.includes(approaching.enablingTool),
        }
      : null,
    deadlines: observation.deadlines.map((d: any) => ({
      id: d.id,
      daysUntil: d.daysUntil,
      overdue: d.overdue === true,
      inPrompt: prompt.includes(d.id),
    })),
    window: {
      promptChars: prompt.length,
      maxPromptChars: window.maxPromptChars,
      overflow: window.overflow,
      truncated: window.truncated === true,
      trimmedSections: window.trimmedSections ?? [],
    },
  };
}

console.log(
  JSON.stringify(
    { seed, days: [await inspectDay(1), await inspectDay(260)] },
    null,
    2,
  ),
);
