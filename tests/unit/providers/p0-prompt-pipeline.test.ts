/** P0 prompt pipeline: severity-ranked alerts, enabling tool names, floor truncation. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type {
  AlertObservation,
  Observation,
} from '../../../src/farmbench/engine/observe.ts';
import {
  buildDayPrompt,
  MIN_USABLE_PROMPT_CHARS,
} from '../../../src/farmbench/providers/session.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

/** Adds many synthetic events so the bounded alert slice must engage. */
async function alertHeavySession() {
  const run = await createRun({ seed: 'p0-alert-trim' });
  const clock = run.state.clock;
  const events = Array.from({ length: 30 }, (_, index) => ({
    id: `EVT-${index}`,
    eventId: 'theft',
    name: `Synthetic event ${index}`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    startTick: clock.ticks,
    expiresAtTick: clock.ticks + 100,
    severity: index < 5 ? ('high' as const) : ('low' as const),
    affectedSystems: [],
  }));
  const source = events[25];
  if (source === undefined) throw new Error('missing synthetic event');
  const duplicated = { ...source, name: 'Synthetic event 25 duplicate' };
  (run as { state: typeof run.state }).state = {
    ...run.state,
    events: [...run.state.events, ...events, duplicated],
  };
  return createSession(run);
}

/** Reads the serialized observation body from a prompt. */
function promptObservation(prompt: string): Observation {
  const line = prompt
    .split('\n')
    .find((candidate) => candidate.startsWith('Observation: '));
  if (line === undefined) throw new Error('prompt has no observation body');
  return JSON.parse(line.slice('Observation: '.length)) as Observation;
}

describe('prompt alert slice', () => {
  test('keeps highest-severity alerts, dedupes ids, and counts dropped alerts', async () => {
    const session = await alertHeavySession();
    const { prompt, window } = buildDayPrompt(session, 0, 6_000);
    const alerts: readonly AlertObservation[] =
      promptObservation(prompt).alerts;
    const ids = alerts.map((alert) => alert.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(window.alertsDropped).toBeGreaterThan(0);
    expect(window.criticalAlertsDropped).toBe(0);
    for (let index = 0; index < 5; index += 1) {
      expect(alerts.some((alert) => alert.id === `event:EVT-${index}`)).toBe(
        true,
      );
    }
    expect(alerts.some((alert) => alert.id === 'event:EVT-5')).toBe(false);
  });
});

describe('prompt tool-name slice', () => {
  test('enabling tools past rank 200 appear before generic names', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const { prompt } = buildDayPrompt(session, 0);
    const line = prompt
      .split('\n')
      .find((candidate) => candidate.startsWith('Available tools: '));
    expect(line).toBeDefined();
    const names = (line ?? '')
      .replace('Available tools: ', '')
      .replace(/\.$/, '')
      .split(', ');
    expect(names.length).toBe(200);
    // Deadline/hunger enabling tools sit past the 200th registered tool but
    // must still be visible in the text prompt.
    expect(names).toContain('manage_livestock');
    expect(names).toContain('get_upcoming_obligations');
    expect(names.indexOf('get_upcoming_obligations')).toBeLessThan(
      names.indexOf('manage_livestock'),
    );
  });
});

describe('prompt floor truncation', () => {
  test('a configured floor cuts with a marker and retains critical context', async () => {
    const run = await createRun({ seed: 'p0-floor' });
    const session = createSession(run);
    const { prompt, window } = buildDayPrompt(session, 0, 10, undefined, {
      minPromptChars: MIN_USABLE_PROMPT_CHARS,
    });
    expect(window.truncated).toBe(true);
    expect(window.overflow).toBe(false);
    expect(prompt.length).toBeLessThanOrEqual(MIN_USABLE_PROMPT_CHARS);
    expect(prompt).toContain('PROMPT TRUNCATED');
    expect(prompt).toContain('"deadlines"');
  });

  test('an unviable floor still reports overflow', async () => {
    const run = await createRun({ seed: 'p0-floor' });
    const session = createSession(run);
    const { prompt, window } = buildDayPrompt(session, 0, 10, undefined, {
      minPromptChars: 10,
    });
    expect(window.overflow).toBe(true);
    expect(window.truncated).toBeUndefined();
    expect(prompt).not.toContain('PROMPT TRUNCATED');
  });
});
