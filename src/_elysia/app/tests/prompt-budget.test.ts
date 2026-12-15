/** Prompt-budget disclosure: recorded turn evidence and its bounded review. */
import { describe, expect, test } from 'bun:test';
import {
  createRun,
  createSession,
  runProviderDay,
  ScriptedProvider,
} from '../src/benchmark.ts';
import {
  MAX_PROMPT_BUDGET_TURNS,
  promptBudgetView,
} from '../src/prompt-budget.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#prompt-budget]]
/** A recorded day: deterministic no-op rounds so the loop advances phases. */
function recordedDayScript() {
  return Array.from({ length: 24 }, () => () => ({
    text: '```json {"calls": []}```',
  }));
}

describe('prompt budget review', () => {
  test('has nothing to review without recorded turns', () => {
    expect(promptBudgetView([])).toBeUndefined();
    expect(promptBudgetView([null, 'turn', { day: 'one' }])).toBeUndefined();
  });

  test('an untrimmed turn yields an honest empty trim list', () => {
    const view = promptBudgetView([
      {
        day: 3,
        phase: 'morning',
        round: 1,
        promptChars: 8_400,
        contextSource: 'model-context:8192',
        contextTokens: 8192,
        budgetChars: 32_768,
        maxPromptChars: 30_000,
      },
    ]);
    expect(view?.source).toBe('model-context:8192');
    expect(view?.contextTokens).toBe(8192);
    expect(view?.degraded).toBe(false);
    expect(view?.budgetChars).toBe(32_768);
    expect(view?.totalTurns).toBe(1);
    expect(view?.trimmedTurns).toBe(0);
    expect(view?.truncatedTurns).toBe(0);
    expect(view?.largestPromptChars).toBe(8_400);
    expect(view?.turns).toEqual([]);
  });

  test('a trimmed turn carries steps, counts, ids and enabling tools', () => {
    const view = promptBudgetView([
      {
        day: 9,
        phase: 'afternoon',
        round: 2,
        promptChars: 6_100,
        contextSource: 'explicit',
        contextTokens: 1500,
        budgetChars: 6_000,
        maxPromptChars: 5_600,
        toolSchemaChars: 300,
        outputReserveChars: 100,
        trimmedSections: ['notices', 'alerts', 'yesterday'],
        alertsDropped: 6,
        criticalAlertsDropped: 2,
        droppedCriticalAlertIds: ['A-1', 'A-2'],
        droppedDeadlineAlertIds: ['A-2'],
        droppedCriticalEnablingTools: ['service_automation'],
        conversationCollapsedRounds: 3,
      },
    ]);
    expect(view?.source).toBe('explicit');
    expect(view?.trimmedTurns).toBe(1);
    const turn = view?.turns[0];
    expect(turn?.trimmedSections).toEqual(['notices', 'alerts', 'yesterday']);
    expect(turn?.alertsDropped).toBe(6);
    expect(turn?.criticalAlertsDropped).toBe(2);
    expect(turn?.droppedCriticalAlertIds).toEqual(['A-1', 'A-2']);
    expect(turn?.droppedDeadlineAlertIds).toEqual(['A-2']);
    expect(turn?.droppedCriticalEnablingTools).toEqual(['service_automation']);
    expect(turn?.collapsedRounds).toBe(3);
    expect(turn?.maxPromptChars).toBe(5_600);
  });

  test('a fallback source is labelled degraded', () => {
    const view = promptBudgetView([
      {
        day: 1,
        phase: 'morning',
        round: 0,
        promptChars: 12_000,
        contextSource: 'fallback:list-error',
        contextTokens: null,
        budgetChars: 12_000,
      },
    ]);
    expect(view?.degraded).toBe(true);
    expect(view?.source).toBe('fallback:list-error');
  });

  test('rows and ids stay bounded', () => {
    const sections = Array.from({ length: 20 }, (_, index) => `step-${index}`);
    const ids = Array.from({ length: 20 }, (_, index) => `A-${index}`);
    const view = promptBudgetView([
      {
        day: 1,
        phase: 'morning',
        round: 0,
        promptChars: 1,
        contextSource: 'x'.repeat(200),
        trimmedSections: sections,
        droppedCriticalAlertIds: ids,
        droppedDeadlineAlertIds: ids,
        droppedCriticalEnablingTools: ids,
      },
    ]);
    expect(view?.source).toHaveLength(96);
    expect(view?.turns[0]?.trimmedSections).toHaveLength(16);
    expect(view?.turns[0]?.droppedCriticalAlertIds).toHaveLength(12);
    expect(view?.turns[0]?.droppedDeadlineAlertIds).toHaveLength(12);
    expect(view?.turns[0]?.droppedCriticalEnablingTools).toHaveLength(12);
    expect(MAX_PROMPT_BUDGET_TURNS).toBeGreaterThan(0);
  });

  test('a provider day records its window disclosure on every turn', async () => {
    const run = await createRun({ seed: 'prompt-budget-evidence' });
    const captured: unknown[] = [];
    const store = {
      recordProviderTurns: (_runId: string, turns: readonly unknown[]) => {
        captured.push(...turns);
      },
      beginInferenceRequest: () => {},
      finishInferenceRequest: () => {},
    };
    const result = await runProviderDay(
      createSession(run),
      new ScriptedProvider(recordedDayScript()),
      {
        model: 'scripted-day',
        maxRoundsPerPhase: 1,
        maxObservationChars: 6_000,
        tools: [],
        telemetry: { runId: 'run-prompt-budget', store },
      },
    );
    expect(result.outcome).toBe('completed');
    expect(captured.length).toBeGreaterThan(0);
    for (const turn of captured) {
      expect(typeof (turn as { maxPromptChars?: unknown }).maxPromptChars).toBe(
        'number',
      );
      expect(typeof (turn as { budgetChars?: unknown }).budgetChars).toBe(
        'number',
      );
    }
    const view = promptBudgetView(captured);
    expect(view?.source).toBe('explicit');
    expect(view?.degraded).toBe(false);
    expect(view?.trimmedTurns).toBeGreaterThan(0);
    expect(view?.turns.length).toBeGreaterThan(0);
    expect(view?.turns[0]?.trimmedSections?.length).toBeGreaterThan(0);
  });
});
