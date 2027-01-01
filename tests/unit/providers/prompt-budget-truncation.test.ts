/** Regression coverage for the prompt-budget-truncation report findings. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promptBudgetView } from '../../../src/_elysia/app/src/prompt-budget.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { writeRunArchiveManifest } from '../../../src/farmbench/persistence/archive.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import { MockProvider } from '../../../src/farmbench/providers/mock.ts';
import {
  buildDayPrompt,
  estimateToolSchemaReservation,
  parseToolCallsFromText,
  providerToolsForSession,
  truncatePromptToFloor,
} from '../../../src/farmbench/providers/prompt.ts';
import { runProviderDay } from '../../../src/farmbench/providers/session.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import { boundToolResultData } from '../../../src/farmbench/runner/dispatcher-transcript.ts';
import { isTranscriptTimelineEntry } from '../../../src/farmbench/runner/timeline.ts';

describe('floor deadline survival', () => {
  test('upcoming deadlines outrank overdue rows in the truncated payload', () => {
    const deadlines = [
      ...Array.from({ length: 10 }, (_, index) => ({
        id: `overdue-${index}`,
        kind: 'filing',
        daysUntil: -7,
        dueDay: 1,
        enablingTool: 'get_upcoming_obligations',
      })),
      {
        id: 'upcoming-tax',
        kind: 'tax',
        daysUntil: 10,
        dueDay: 270,
        enablingTool: 'pay_estimated_tax',
      },
    ];
    const cut = truncatePromptToFloor('x'.repeat(5_000), 2_000, {
      alerts: [],
      deadlines,
    } as never);
    expect(cut).not.toBeNull();
    expect(cut).toContain('upcoming-tax');
    expect(cut).toContain('pay_estimated_tax');
  });
});

describe('window evidence', () => {
  test('the floor cut is named and reports characters cut', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run) as never;
    const built = buildDayPrompt(session, 0, 12_000, undefined, [], {
      minPromptChars: 4_000,
    });
    expect(built.window.truncated).toBe(true);
    expect(built.window.trimmedSections).toContain('floor');
    expect(built.window.charsCut).toBeGreaterThan(0);
    expect(built.window.preTrimChars).toBeGreaterThan(
      built.window.estimatedChars,
    );
    expect(built.window.contextSource).toBeUndefined();
    const disclosed = buildDayPrompt(session, 0, 12_000, undefined, [], {
      contextSource: 'fallback:empty-list',
      contextTokens: null,
      contextDegraded: true,
    });
    expect(disclosed.window.contextSource).toBe('fallback:empty-list');
    expect(disclosed.window.contextDegraded).toBe(true);
    expect(disclosed.window.contextTokens).toBeNull();
  });

  test('the floor deadline slice records dropped deadline ids', async () => {
    const run = await createRun({ seed: '1' });
    const state = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day: 260,
        yearIndex: 0,
        phase: 'morning' as const,
        ticks: 259 * 4,
      },
    };
    const session = {
      ...createSession(run),
      run: { ...run, state },
    } as never;
    const built = buildDayPrompt(session, 0, 12_000, undefined, [], {
      minPromptChars: 4_000,
    });
    expect(built.window.droppedDeadlineIdsTotal ?? 0).toBeGreaterThan(0);
    expect((built.window.droppedDeadlineIds ?? []).length).toBeLessThanOrEqual(
      8,
    );
    expect(built.window.droppedDeadlineIdsTotal).toBeGreaterThanOrEqual(
      (built.window.droppedDeadlineIds ?? []).length,
    );
  });

  test('a model-derived window reserves output and keeps a positive prompt budget', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const day = await runProviderDay(
      session,
      new MockProvider([
        { id: 'probe-model', contextTokens: 4_000, supportsTools: true },
      ]),
      { model: 'probe-model', maxRoundsPerPhase: 1 },
    );
    expect(day.outcome).toBe('completed');
    const turn = day.transcript[0];
    expect(turn?.maxPromptChars ?? 0).toBeGreaterThan(0);
    expect(turn?.outputReserveChars ?? 0).toBeGreaterThan(0);
    expect(turn?.maxPromptChars).toBe(
      (turn?.budgetChars ?? 0) -
        (turn?.toolSchemaChars ?? 0) -
        (turn?.outputReserveChars ?? 0),
    );
    expect(turn?.promptContentHash).toMatch(/^[0-9a-f]{64}$/);
    const tools = providerToolsForSession(session, 'baseline');
    expect(estimateToolSchemaReservation(tools, 16_000)).toBeLessThanOrEqual(
      4_000,
    );
  });
});

describe('bounded tool results', () => {
  test('oversized critical preview keeps ids and survives undefined values', () => {
    const data = {
      alerts: [{ id: 'A-1', severity: 'high', message: 'x'.repeat(2_000) }],
      deadlines: Array.from({ length: 12 }, (_, index) => ({
        id: `D-${index}`,
        daysUntil: index,
        dueDay: index + 1,
        enablingTool: 'get_upcoming_obligations',
      })),
      filler: 'y'.repeat(600_000),
      undef: undefined,
    };
    const bounded = boundToolResultData(data) as {
      readonly truncated: boolean;
      readonly digest: string;
      readonly preview: string;
    };
    expect(bounded.truncated).toBe(true);
    expect(bounded.digest).toMatch(/^[0-9a-f]{64}$/);
    expect(bounded.preview).toContain('A-1');
    expect(bounded.preview).toContain('D-0');
    expect(bounded.preview.length).toBeLessThanOrEqual(2_000);
    expect(bounded.preview).not.toContain('"N item(s)"');
  });
});

describe('mock provider day loop', () => {
  test('MockProvider emits a parseable call envelope', async () => {
    const response = await new MockProvider().invoke({
      model: 'mock',
      prompt: 'hello world',
    });
    const parsed = parseToolCallsFromText(response.text);
    expect(parsed.parseError).toBeNull();
    expect(parsed.calls).toEqual([]);
    expect(response.text).toContain('mock response');
  });
});

describe('dashboard prompt-budget review', () => {
  test('keeps floor accounting, dropped totals and withheld critical alerts', () => {
    const view = promptBudgetView([
      {
        day: 1,
        phase: 'morning',
        round: 0,
        promptChars: 4_000,
        budgetChars: 12_000,
        maxPromptChars: 9_952,
        toolSchemaChars: 0,
        outputReserveChars: 2_048,
        truncated: true,
        charsCut: 6_000,
        preTrimChars: 10_000,
        trimmedSections: ['floor'],
        droppedCriticalAlertIds: ['A-1'],
        droppedCriticalAlertIdsTotal: 12,
        droppedDeadlineAlertIds: ['D-1'],
        droppedDeadlineAlertIdsTotal: 9,
        droppedCriticalEnablingTools: ['repair_machine'],
        droppedCriticalEnablingToolsTotal: 3,
        unobservableCriticalAlerts: [
          {
            id: 'hidden-1',
            severity: 'high',
            enablingTool: 'repair_machine',
            deadlineDay: 3,
            presentInPrompt: false,
          },
        ],
      },
    ]);
    const turn = view?.turns[0];
    expect(turn?.charsCut).toBe(6_000);
    expect(turn?.preTrimChars).toBe(10_000);
    expect(turn?.droppedCriticalAlertIdsTotal).toBe(12);
    expect(turn?.droppedDeadlineAlertIdsTotal).toBe(9);
    expect(turn?.droppedCriticalEnablingToolsTotal).toBe(3);
    expect(turn?.unobservableCriticalAlerts?.[0]?.id).toBe('hidden-1');
    expect(view?.trimmedTurns).toBe(1);
  });
});

describe('transcript artifact', () => {
  test('finalizing a run writes transcript.json from stored entries', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-transcript-artifact-'));
    try {
      const run = await createRun({ seed: '1' });
      const store = openRunStore(join(dir, 'run.sqlite'));
      store.createRun(
        {
          runId: 'transcript-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      store.appendTranscriptEntries('transcript-run', [
        {
          tick: 0,
          phase: 'morning',
          round: 1,
          toolCalls: ['get_observation'],
          errorCode: null,
        },
      ]);
      store.close();
      const archive = await writeRunArchiveManifest(dir, 'transcript-run');
      expect(
        archive.entries.some((entry) => entry.path === 'transcript.json'),
      ).toBe(true);
      const transcript = JSON.parse(
        readFileSync(join(dir, 'transcript.json'), 'utf8'),
      ) as unknown[];
      expect(transcript).toHaveLength(1);
      expect(transcript.every(isTranscriptTimelineEntry)).toBe(true);
      const artifact = transcript[0] as {
        readonly toolCalls: readonly string[];
      };
      expect(artifact.toolCalls).toEqual(['get_observation']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
