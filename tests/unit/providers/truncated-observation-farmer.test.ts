/** Regression coverage for the truncated-observation farmer perception path.
 *
 * Covers the findings from
 * prompt_results/testing-readiness/truncated-observation-farmer:
 * - severity-ranked notice caps (engine and prompt side),
 * - a hard 4,000-character floor that never returns null under alert flood,
 * - bounded native tool-schema accounting for discovered windows,
 * - embedded-action enabling tools promoted into the 200-name slice,
 * - line-safe floor cuts that keep the `(+N more in native schemas)` disclosure,
 * - replay totals and unobservable critical alerts on transcript evidence.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  type Observation,
} from '../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  estimateToolSchemaReservation,
  truncatePromptToFloor,
} from '../../../src/farmbench/providers/prompt.ts';
import {
  buildDayPrompt,
  MIN_USABLE_PROMPT_CHARS,
  providerToolsForSession,
  runProviderDay,
} from '../../../src/farmbench/providers/session.ts';
import {
  type ProviderAdapter,
  type ProviderRequest,
  requestFingerprint,
} from '../../../src/farmbench/providers/types.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';

function syntheticEvent(
  index: number,
  severity: 'high' | 'low',
  clock: FarmState['clock'],
) {
  return {
    id: `EVT-${String(index).padStart(3, '0')}`,
    eventId: 'theft',
    name: `Synthetic event ${index} (${severity})`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    startTick: clock.ticks,
    expiresAtTick: clock.ticks + 100,
    severity,
    affectedSystems: [],
  };
}

function syntheticPond(index: number, fieldId: string) {
  return {
    id: `POND-${String(index).padStart(2, '0')}`,
    fieldId,
    acres: 1,
    installedYearIndex: 0,
    installedDay: 1,
    healthPct: 90,
    fingerlings: 500,
    oxygenPct: 20,
  };
}

async function floodedRun() {
  const run = await createRun({ seed: SEED });
  const clock = run.state.clock;
  const fieldId = run.state.fields[0]?.id ?? 'F-001';
  const highEvents = Array.from({ length: 30 }, (_, index) =>
    syntheticEvent(index, 'high', clock),
  );
  const lowEvents = Array.from({ length: 40 }, (_, index) =>
    syntheticEvent(100 + index, 'low', clock),
  );
  const notices = Array.from({ length: 150 }, (_, index) => ({
    id: `NOT-${String(index).padStart(3, '0')}`,
    code: index === 3 ? 'MACHINE_BREAKDOWN' : 'FUEL_RESERVE_LOW',
    message:
      index === 3
        ? 'MACHINE_BREAKDOWN high-severity notice inserted early'
        : `Synthetic low-severity notice ${index}`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
  }));
  const ponds = Array.from({ length: 12 }, (_, index) =>
    syntheticPond(index, fieldId),
  );
  (run as { state: FarmState }).state = {
    ...run.state,
    events: [...run.state.events, ...highEvents, ...lowEvents],
    notices: [...run.state.notices, ...notices],
    extendedSystems: {
      ...(run.state.extendedSystems ?? {}),
      aquaculture: { ponds },
    },
  } as FarmState;
  return run;
}

function observationBody(prompt: string): Record<string, unknown> | null {
  const line = prompt
    .split('\n')
    .find((candidate) => candidate.startsWith('Observation: '));
  if (line === undefined) return null;
  try {
    return JSON.parse(line.slice('Observation: '.length)) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

function toolsLine(prompt: string): string {
  return (
    prompt
      .split('\n')
      .find((candidate) => candidate.startsWith('Available tools: ')) ?? ''
  );
}

function toolNames(prompt: string): string[] {
  return toolsLine(prompt)
    .replace('Available tools: ', '')
    .replace(/\.$/, '')
    .replace(/ \(\+\d+ more in native schemas\)$/, '')
    .split(', ')
    .filter((name) => name.length > 0);
}

function stubProvider(
  models?: { id: string; contextTokens: number }[],
): ProviderAdapter {
  return {
    name: 'test-stub',
    ...(models === undefined ? {} : { listModels: async () => models }),
    invoke: async (request: ProviderRequest) => ({
      text: '',
      model: request.model,
      tokensUsed: 0,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      latencyMs: 0,
      finishReason: 'stop' as const,
      toolCalls: [],
      promptFingerprint: requestFingerprint(request),
    }),
  };
}

describe('severity-ranked notice caps', () => {
  test('an early high-severity notice survives the engine and prompt caps', async () => {
    const run = await floodedRun();
    const observation = buildObservation(run.state, { seed: run.seed });
    expect(observation.notices.length).toBe(100);
    expect(observation.noticesDropped).toBe(50);
    expect(
      observation.notices.some((notice) => notice.code === 'MACHINE_BREAKDOWN'),
    ).toBe(true);
    expect(observation.notices.some((notice) => 'severity' in notice)).toBe(
      true,
    );

    const session = createSession(run);
    const built = buildDayPrompt(session, 0);
    const body = observationBody(built.prompt);
    const notices = (body?.notices ?? []) as {
      id: string;
      code: string;
      severity?: string;
    }[];
    expect(notices.length).toBe(25);
    expect(notices.some((notice) => notice.code === 'MACHINE_BREAKDOWN')).toBe(
      true,
    );
  });

  test('low-severity notices fill the remainder of the prompt cap', async () => {
    const run = await floodedRun();
    const observation = buildObservation(run.state, { seed: run.seed });
    const session = createSession(run);
    const built = buildDayPrompt(session, 0);
    const body = observationBody(built.prompt);
    const notices = (body?.notices ?? []) as {
      id: string;
      code: string;
    }[];
    expect(notices.some((notice) => notice.code === 'FUEL_RESERVE_LOW')).toBe(
      true,
    );
    expect(observation.notices.length).toBeGreaterThan(notices.length);
  });

  test('the prompt notice cap recomputes notice accounting after trimming', async () => {
    const run = await floodedRun();
    const session = createSession(run);
    const built = buildDayPrompt(session, 0);
    const body = observationBody(built.prompt);
    const notices = (body?.notices ?? []) as unknown[];
    expect(notices.length).toBe(25);
    expect(body?.noticeCount).toBe(150);
    expect(body?.noticesShown).toBe(25);
    expect(body?.noticesDropped).toBe(125);
  });

  test('the prompt notice cap keeps actionable notices ahead of passive ids', async () => {
    const run = await createRun({ seed: SEED });
    const clock = run.state.clock;
    const passive = Array.from({ length: 30 }, (_, index) => ({
      id: `NOTICE-PASSIVE-${String(index).padStart(3, '0')}`,
      code: 'SYNTHETIC_PASSIVE_NOTICE',
      message: `Passive notice ${index}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
    }));
    const actionable = {
      id: 'NOTICE-ACTION-000',
      code: 'MACHINE_BREAKDOWN',
      message: 'Actionable notice with an early-sorting id',
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
    };
    (run as { state: FarmState }).state = {
      ...run.state,
      notices: [...passive, actionable, ...passive],
    } as FarmState;
    const session = createSession(run);
    const built = buildDayPrompt(session, 0);
    const body = observationBody(built.prompt);
    const notices = (body?.notices ?? []) as { id: string }[];
    expect(notices.length).toBe(25);
    expect(notices.some((notice) => notice.id === 'NOTICE-ACTION-000')).toBe(
      true,
    );
  });
});

describe('4,000-character floor under alert flood', () => {
  test('buildDayPrompt honours the floor instead of returning overflow', async () => {
    const run = await floodedRun();
    const session = createSession(run);
    const built = buildDayPrompt(session, 0, 10, undefined, {
      minPromptChars: MIN_USABLE_PROMPT_CHARS,
    });
    expect(built.prompt.length).toBeLessThanOrEqual(MIN_USABLE_PROMPT_CHARS);
    expect(built.window.truncated).toBe(true);
    expect(built.window.overflow).toBe(false);
    expect(built.prompt).toContain('PROMPT TRUNCATED');
    expect(built.prompt).toContain('criticalEnablingTools');
    expect(built.prompt).toMatch(/manage_fish_pond|manage_livestock/);
  });

  test('truncatePromptToFloor never returns null for 30 high + 12 deadline alerts', () => {
    const alerts = Array.from({ length: 30 }, (_, index) => ({
      id: `crit-${index}`,
      kind: 'event',
      severity: 'high' as const,
      message: `Critical alert ${index} with a long explanatory message that should not break the floor`,
      enablingTool: index % 2 === 0 ? 'repair_machine' : 'manage_storage',
      deadlineDay: index < 12 ? index + 1 : undefined,
    }));
    const observation = {
      alerts,
      deadlines: [],
    } as unknown as Observation;
    const cut = truncatePromptToFloor(
      'x'.repeat(9000),
      MIN_USABLE_PROMPT_CHARS,
      observation,
      alerts.slice(25),
    );
    expect(cut).not.toBeNull();
    expect((cut ?? '').length).toBeLessThanOrEqual(MIN_USABLE_PROMPT_CHARS);
    expect(cut ?? '').toContain('PROMPT TRUNCATED');
    expect(cut ?? '').toContain('repair_machine');
  });
});

describe('bounded tool-schema accounting', () => {
  test('a 4,000-token discovered window keeps a positive prompt budget', async () => {
    const run = await floodedRun();
    const session = createSession(run);
    const tools = providerToolsForSession(session);
    const reservation = estimateToolSchemaReservation(tools, 16_000);
    expect(reservation).toBeGreaterThan(0);
    expect(reservation).toBeLessThanOrEqual(4_000);

    const built = buildDayPrompt(session, 0, 16_000, undefined, {
      toolSchemaChars: reservation,
      outputTokenReserve: 512,
      minPromptChars: MIN_USABLE_PROMPT_CHARS,
    });
    expect(built.window.maxPromptChars).toBeGreaterThan(0);
  });

  test('runProviderDay completes with a discovered window under flood', async () => {
    const run = await floodedRun();
    const session = createSession(run);
    const day = await runProviderDay(
      session,
      stubProvider([{ id: 'probe-model', contextTokens: 4000 }]),
      { model: 'probe-model', maxRoundsPerPhase: 1 },
    );
    expect(day.outcome).toBe('completed');
    const window = day.transcript[0];
    expect(window?.maxPromptChars ?? 0).toBeGreaterThan(0);
    expect(window?.toolSchemaChars ?? 0).toBeLessThanOrEqual(4_000);
    expect(window?.truncated).toBe(true);
  });
});

describe('embedded-action enabling tools in the 200-name slice', () => {
  test('manage_poultry is promoted from a composite alert hint', async () => {
    const run = await floodedRun();
    const session = createSession(run);
    const built = buildDayPrompt(session, 0);
    const names = toolNames(built.prompt);
    expect(names.length).toBe(200);
    expect(names).toContain('manage_poultry');
    expect(names).toContain('manage_water_ops');
    expect(toolsLine(built.prompt)).toMatch(/\(\+\d+ more in native schemas\)/);
  });
});

describe('line-safe floor cuts', () => {
  test('the Available tools line keeps its disclosure and full names', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const built = buildDayPrompt(session, 0, 12_000, undefined, {
      toolSchemaChars: 2_600_000,
      outputTokenReserve: 512,
      minPromptChars: MIN_USABLE_PROMPT_CHARS,
    });
    expect(built.prompt.length).toBeLessThanOrEqual(MIN_USABLE_PROMPT_CHARS);
    expect(built.window.truncated).toBe(true);
    const line = toolsLine(built.prompt);
    expect(line).toMatch(/\(\+\d+ more in native schemas\)\.$/);
    const names = toolNames(built.prompt);
    expect(names.length).toBeGreaterThan(0);
    expect(names.every((name) => /^[a-z0-9_]+$/.test(name))).toBe(true);
  });
});

describe('replay evidence totals and unobservable critical alerts', () => {
  test('transcript carries dropped totals', async () => {
    const run = await floodedRun();
    const session = createSession(run);
    const day = await runProviderDay(session, stubProvider(), {
      model: 'probe-model',
      maxRoundsPerPhase: 1,
    });
    const window = day.transcript[0];
    const criticalTotal = window?.droppedCriticalAlertIdsTotal;
    expect(criticalTotal).toBeGreaterThan(
      window?.droppedCriticalAlertIds?.length ?? 0,
    );
    expect(window?.droppedDeadlineAlertIdsTotal).toBeGreaterThan(
      window?.droppedDeadlineAlertIds?.length ?? 0,
    );
    const toolsList = window?.droppedCriticalEnablingTools ?? [];
    expect(
      window?.droppedCriticalEnablingToolsTotal ?? toolsList.length,
    ).toBeGreaterThanOrEqual(toolsList.length);
  });

  test('reduced observability records withheld critical alerts', async () => {
    const run = await floodedRun();
    const session = createSession(run);
    const day = await runProviderDay(session, stubProvider(), {
      model: 'probe-model',
      maxRoundsPerPhase: 1,
      observability: 'delayed',
    });
    const window = day.transcript[0];
    expect((window?.unobservableCriticalAlerts ?? []).length).toBeGreaterThan(
      0,
    );
    expect((window?.unobservableCriticalAlerts ?? [])[0]?.presentInPrompt).toBe(
      false,
    );
  });
});
