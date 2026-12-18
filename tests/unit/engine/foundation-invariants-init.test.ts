/** Regression: loading work orders must not re-enter foundation invariants mid-initialization. */
import { describe, expect, test } from 'bun:test';
import { FOUNDATION_EFFECT_WHITELISTS } from '../../../src/farmbench/engine/scheduler/work-orders.ts';

// @lat: [[unit-engine#Engine unit tests#work orders]]
describe('work-order module initialization', () => {
  test('foundation invariants load after the work-order graph', async () => {
    const { assertFoundationSeams } = await import(
      '../../../src/farmbench/engine/state/invariants-foundation.ts'
    );
    expect(typeof assertFoundationSeams).toBe('function');
  });

  test('whitelists match the dependency-free foundation leaf', async () => {
    const leaf = await import(
      '../../../src/farmbench/engine/state/foundation-seams.ts'
    );
    expect([...FOUNDATION_EFFECT_WHITELISTS.growthStages]).toEqual([
      ...leaf.GROWTH_STAGE_AT_APPLICATION,
    ]);
    expect([...FOUNDATION_EFFECT_WHITELISTS.verifyChecks]).toEqual([
      ...leaf.VERIFY_CHECK_KINDS,
    ]);
    expect([...FOUNDATION_EFFECT_WHITELISTS.qualityGrades]).toEqual([
      ...leaf.QUALITY_GRADES,
    ]);
    expect(FOUNDATION_EFFECT_WHITELISTS.maxTankMixIds).toBe(
      leaf.FOUNDATION_BOUNDS.maxTankMixIds,
    );
    expect(FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength).toBe(
      leaf.FOUNDATION_BOUNDS.maxNoteLength,
    );
  });
});
