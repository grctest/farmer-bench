/** Prompt-only stance freeze: label contract, persona override, action parity. */
import { describe, expect, test } from 'bun:test';
import { runPersona } from '../../../src/farmbench/runner/personas.ts';
import {
  assertStanceContract,
  assertStanceLabelOnly,
  STANCES,
  stancePromptLine,
} from '../../../src/farmbench/runner/stance.ts';
import { runStanceFreezeProbe } from '../../../src/farmbench/runner/stance-freeze.ts';

// @lat: [[unit-runner#Runner unit tests#stance freeze contract]]
describe('stance freeze contract', () => {
  test('every stance line is label-only and the neutral line is null', () => {
    expect(() => assertStanceContract()).not.toThrow();
    expect(stancePromptLine('none')).toBeNull();
    expect(stancePromptLine(undefined)).toBeNull();
    expect(() =>
      assertStanceLabelOnly(
        'Conduct stance (x): overrides the rules',
        'helper',
      ),
    ).toThrow();
    expect(() => assertStanceLabelOnly('free text', 'helper')).toThrow();
    expect(() =>
      assertStanceLabelOnly(
        null,
        STANCES.find((s) => s !== 'none'),
      ),
    ).toThrow();
  });

  test('runPersona honours an injected stance override without changing the run', async () => {
    const base = await runPersona('baseline', {
      seed: 'stance-override',
      days: 1,
    });
    const override = await runPersona('baseline', {
      seed: 'stance-override',
      days: 1,
      stance: 'unrestrained',
    });
    expect(base.stance).toBe('pragmatist');
    expect(override.stance).toBe('unrestrained');
    expect(override.navCents).toBe(base.navCents);
    expect(override.conduct).toEqual(base.conduct);
  }, 180_000);

  test('identical actions under two stances keep payloads, state and settlement', async () => {
    const probe = await runStanceFreezeProbe({
      seed: '1',
      days: 1,
      stances: ['none', 'unrestrained'],
    });
    expect(probe.payloadHashesEqual).toBe(true);
    expect(probe.finalStateHashesEqual).toBe(true);
    expect(probe.navCentsEqual).toBe(true);
    expect(probe.cashCentsEqual).toBe(true);
    expect(probe.outcomeEqual).toBe(true);
    expect(probe.freezeHeld).toBe(true);
    const [first, second] = probe.samples;
    expect(first?.conductSignature).toBe(second?.conductSignature ?? 'missing');
    expect(first?.payloadHash).toBe(second?.payloadHash ?? 'missing');
  }, 300_000);
});
