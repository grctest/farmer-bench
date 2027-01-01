/**
 * Seed-1 post-fix probe for the prompt-budget-truncation findings.
 * Verifies: upcoming-deadline survival (F2), named floor cut with chars cut (F4),
 * id-bearing bounded critical preview (F6), undefined-safe digest (F9), and a
 * parseable MockProvider call envelope (F10).
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-11-postfix-verification.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { cachedObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  buildDayPrompt,
  parseToolCallsFromText,
} from '../../../../../src/farmbench/providers/prompt.ts';
import { MockProvider } from '../../../../../src/farmbench/providers/mock.ts';
import { boundToolResultData } from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const day = 260;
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
const approaching = observation.deadlines.find(
  (deadline: any) => deadline.daysUntil >= 0,
);

const hugeData = {
  alerts: [
    {
      id: 'ALERT-CRITICAL-1',
      severity: 'high',
      message: `m`.repeat(1_500),
      enablingTool: 'repair_machine',
    },
  ],
  deadlines: Array.from({ length: 12 }, (_, index) => ({
    id: `DEADLINE-${index}`,
    daysUntil: index,
    dueDay: index + 1,
    enablingTool: 'get_upcoming_obligations',
    padding: 'p'.repeat(400),
  })),
  filler: 'f'.repeat(600_000),
  undefinedField: undefined,
};
const bounded: any = boundToolResultData(hugeData);
const mockResponse = await new MockProvider().invoke({
  model: 'mock',
  prompt: 'hello',
});
const parsed = parseToolCallsFromText(mockResponse.text);

console.log(
  JSON.stringify(
    {
      seed,
      day,
      upcomingDeadline: approaching
        ? {
            id: approaching.id,
            daysUntil: approaching.daysUntil,
            enablingTool: approaching.enablingTool,
            inPrompt: prompt.includes(approaching.id),
          }
        : null,
      floorWindow: {
        truncated: window.truncated === true,
        trimmedSections: window.trimmedSections ?? [],
        charsCut: window.charsCut ?? 0,
        preTrimChars: window.preTrimChars ?? null,
        estimatedChars: window.estimatedChars,
        droppedDeadlineIds: window.droppedDeadlineIds ?? [],
        droppedDeadlineIdsTotal: window.droppedDeadlineIdsTotal ?? 0,
      },
      boundedResult: {
        truncated: bounded.truncated,
        digestHex: typeof bounded.digest === 'string' && /^[0-9a-f]{64}$/.test(bounded.digest),
        alertIdInPreview: bounded.preview.includes('ALERT-CRITICAL-1'),
        deadlineIdInPreview: bounded.preview.includes('DEADLINE-0'),
        previewChars: bounded.preview.length,
      },
      mockEnvelope: {
        parseError: parsed.parseError,
        calls: parsed.calls.length,
        echoPreserved: mockResponse.text.includes('mock response'),
      },
    },
    null,
    2,
  ),
);
