/** Perturbation round trip: prompt surface, marker integrity and deterministic driver. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildDayPrompt } from '../../../src/farmbench/providers/session.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import { applyPromptPerturbation } from '../../../src/farmbench/runner/perturbation.ts';
import { runPerturbationRoundtripDay } from '../../../src/farmbench/runner/perturbation-roundtrip.ts';

// @lat: [[unit-runner#Runner unit tests#prompt/interface perturbation]]
describe('perturbation round trip', () => {
  test('the truncated-list marker is not suffixed by the renamed profile', () => {
    const prompt =
      'Available tools: plant_field, get_observation (+320 more in native schemas).';
    const renamed = applyPromptPerturbation(prompt, 'renamed');
    expect(renamed).toContain(
      'plant_field_v2, get_observation_v2 (+320 more in native schemas).',
    );
    expect(renamed).not.toContain('more in native schemas)_v2');
  });

  test('renamed prompt exposes only aliases while state stays canonical', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const { prompt } = buildDayPrompt(session, 0, 20_000, 'none', [], {
      perturbation: 'renamed',
      includeToolSignatures: true,
    });
    expect(prompt).toContain('Core tool args: plant_field_v2(');
    expect(prompt).not.toMatch(/\bplant_field\b(?!_v2)/);
    expect(prompt).not.toMatch(/\bget_observation\b(?!_v2)/);
    expect(prompt).not.toMatch(/\brepair_machine\b(?!_v2)/);
    expect(prompt).not.toContain('more in native schemas)_v2');
  });

  test('the deterministic scripted provider driver emits aliases and translates them', async () => {
    const result = await runPerturbationRoundtripDay('1', 'renamed');
    expect(result.outcome).toBe('completed');
    expect(result.emittedCalls).toEqual([
      'order_input_v2',
      'start_work_order_v2',
      'get_field_status_v2',
      'get_work_orders_v2',
      'get_observation_v2',
    ]);
    expect(result.transcriptCalls).toEqual([
      'order_input',
      'start_work_order',
      'get_field_status',
      'get_work_orders',
      'get_observation',
    ]);
    expect(result.toolCallTranslations).toHaveLength(5);
    expect(result.aliasInState).toBe(false);
  });
});
