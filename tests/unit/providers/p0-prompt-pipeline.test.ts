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

// @lat: [[unit-providers#Provider unit tests#p0-prompt-pipeline]]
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
  test('deadline enabling tools are visible in the 200-name tool slice', async () => {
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
    expect(names).toContain('manage_livestock');
    expect(names).toContain('get_upcoming_obligations');
    expect(names.indexOf('get_upcoming_obligations')).toBeLessThan(200);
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

  test('a floor cut keeps the reply protocol and caller-price guard', async () => {
    const run = await createRun({ seed: 'p0-floor-protocol' });
    const session = createSession(run);
    for (const budget of [3_000, 4_000, 5_000]) {
      const { prompt, window } = buildDayPrompt(session, 0, budget, undefined, {
        minPromptChars: MIN_USABLE_PROMPT_CHARS,
      });
      expect(window.truncated).toBe(true);
      expect(prompt).toContain('Reply with fenced JSON');
      expect(prompt).toContain('priceCents is ignored');
    }
  });
});

describe('prompt trim steps for the largest reference sections', () => {
  test('bounded contractor quotes, catalogues and v6 rows trim before the cut', async () => {
    const run = await createRun({ seed: 'p0-trim-sections' });
    const session = createSession(run);
    const { prompt, window } = buildDayPrompt(session, 1, 5_000);
    expect(window.trimmedSections).toContain('contractor');
    expect(window.trimmedSections).toContain('catalogues');
    expect(window.trimmedSections).toContain('v6');
    const body = promptObservation(prompt) as unknown as {
      contractor: { quotes: Record<string, { weeks: unknown[] }> };
      catalogues: { sensors: unknown[] };
    };
    expect(
      body.contractor.quotes['spraying']?.weeks.length,
    ).toBeLessThanOrEqual(4);
    expect(body.catalogues.sensors.length).toBeLessThanOrEqual(4);
  });
});
