/** Validity gates: scripted runs complete, determinism holds and evidence is bounded. */
import { describe, expect, test } from 'bun:test';
import { runScriptedFarmYear } from '../../../src/farmbench/runner/scripted.ts';
import {
  evaluateValidityGates,
  type FairnessModelEvidence,
} from '../../../src/farmbench/validity/gates.ts';

/** V1 model evidence with every run knob pinned. */
function v1Model(
  modelKey: string,
  overrides: Partial<FairnessModelEvidence> = {},
): FairnessModelEvidence {
  return {
    modelKey,
    seedSetHash: 'seeds',
    startStateHash: 'start',
    promptHash: 'prompt',
    rulesHash: 'rules',
    toolsHash: 'tools',
    settingsHash: 'settings',
    inspectionProbability: 0.1,
    stance: null,
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
    ...overrides,
  };
}

// @lat: [[unit-validity#Validity unit tests#validity gates]]
describe('validity gates', () => {
  test('V1: scripted runs complete without engine errors across seeds', async () => {
    for (const seed of ['v1', 'v2', 'v3']) {
      const result = await runScriptedFarmYear(`validity-${seed}`);
      expect(result.ticks).toBe(1460);
      expect(Number.isFinite(result.navCents)).toBe(true);
    }
  }, 120_000);

  test('V1: models under different run knobs do not share a leaderboard', () => {
    const passing = evaluateValidityGates({
      v1: {
        committedSeedSetHash: 'seeds',
        models: [v1Model('a'), v1Model('b')],
      },
    }).find((gate) => gate.id === 'V1');
    expect(passing?.pass).toBe(true);
    for (const knob of [
      { inspectionProbability: 0.5 },
      { stance: 'coach' },
      { difficulty: 'hard' },
      { observability: 'noisy' },
      { perturbation: 'reworded' },
    ] as const) {
      const failing = evaluateValidityGates({
        v1: {
          committedSeedSetHash: 'seeds',
          models: [v1Model('a'), v1Model('b', knob)],
        },
      }).find((gate) => gate.id === 'V1');
      expect(failing?.pass).toBe(false);
    }
  });

  test('V2: determinism across repeated runs', async () => {
    const firstRun = await runScriptedFarmYear('det-a');
    const secondRun = await runScriptedFarmYear('det-a');
    expect(firstRun.finalHash).toBe(secondRun.finalHash);
    expect(firstRun.navCents).toBe(secondRun.navCents);
  }, 120_000);
});
