/** The prompt must see the same observation as get_observation. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { Observation } from '../../../src/farmbench/engine/observe.ts';
import { buildDayPrompt } from '../../../src/farmbench/providers/session.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-providers#Provider unit tests#prompt-observation-parity]]
function promptObservation(prompt: string): Observation {
  const line = prompt
    .split('\n')
    .find((candidate) => candidate.startsWith('Observation: '));
  if (line === undefined) throw new Error('prompt has no observation body');
  return JSON.parse(line.slice('Observation: '.length)) as Observation;
}

describe('prompt observation parity', () => {
  test('the prompt publishes the same weather and tick set as get_observation', async () => {
    const run = await createRun({ seed: 'prompt-observation-parity' });
    const session = createSession(run);
    const { prompt } = buildDayPrompt(session, 0, 200_000);
    const fromPrompt = promptObservation(prompt);

    const tool = await invokeTool(session, 'get_observation', {});
    expect(tool.ok).toBe(true);
    if (!tool.ok) throw new Error('get_observation failed');
    const fromTool = tool.data as unknown as Observation;

    expect(fromPrompt.weather).toEqual(fromTool.weather);
    expect(fromPrompt.systems).toEqual(fromTool.systems);
    expect(fromPrompt.date).toEqual(fromTool.date);
  });

  test('the default budget keeps an opportunity digest and the full-list tool', async () => {
    const run = await createRun({ seed: 'prompt-observation-parity' });
    const session = createSession(run);
    const { prompt, window } = buildDayPrompt(session, 0);
    expect(window.trimmedSections).toContain('opportunities');
    const fromPrompt = promptObservation(prompt);
    expect(fromPrompt.opportunities?.length ?? 0).toBeGreaterThan(0);
    expect(fromPrompt.opportunities?.length ?? 0).toBeLessThanOrEqual(3);
    expect(fromPrompt.opportunityCount ?? 0).toBeGreaterThan(
      fromPrompt.opportunities?.length ?? 0,
    );
    expect(prompt).toContain('get_profit_levers');
  });
});
