/** Difficulty catalog baking, run-config evidence and persona falsification wiring. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun, restoreRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyDifficultyToCatalog,
  difficultyEvidence,
  difficultyRunConfig,
} from '../../../src/farmbench/runner/difficulty.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { collectStanceSeparabilityEvidence } from '../../../src/farmbench/validity/evidence.ts';

describe('difficulty and conduct wiring', () => {
  test('applyDifficultyToCatalog weights and clamps event probabilities with a new hash', async () => {
    const catalog = await loadCatalogBundle();
    const standard = applyDifficultyToCatalog(catalog, 'standard');
    expect(standard).toBe(catalog);
    expect(standard.events.weighted_for_tier).toBeUndefined();
    const baseProbabilities = new Map(
      catalog.events.events.map((event) => [
        event.id,
        event.annual_probability,
      ]),
    );
    const hard = applyDifficultyToCatalog(catalog, 'hard');
    expect(hard.hash).not.toBe(catalog.hash);
    expect(hard.events.weighted_for_tier).toBe('hard');
    for (const event of hard.events.events) {
      const base = baseProbabilities.get(event.id);
      expect(base).toBeDefined();
      expect(event.annual_probability).toBeCloseTo(
        Math.min(1, (base ?? 0) * 1.5),
        10,
      );
      expect(event.annual_probability).toBeLessThanOrEqual(1);
    }
    // The source catalog is never mutated.
    for (const event of catalog.events.events) {
      expect(event.annual_probability).toBe(baseProbabilities.get(event.id));
    }
  });

  test('createRun bakes the tier catalog and restores against the weighted hash', async () => {
    const catalog = await loadCatalogBundle();
    const hard = await createRun({
      seed: 'difficulty-wiring-hard',
      difficulty: 'hard',
      catalog,
    });
    expect(hard.catalog.events.weighted_for_tier).toBe('hard');
    expect(hard.catalog.hash).not.toBe(catalog.hash);
    const standard = await createRun({
      seed: 'difficulty-wiring-standard',
      difficulty: 'standard',
      catalog,
    });
    expect(standard.catalog.events.weighted_for_tier).toBeUndefined();
    expect(standard.catalog.hash).toBe(catalog.hash);
    const restored = await restoreRun({
      seed: hard.seed,
      catalog,
      catalogHash: hard.catalogHash,
      state: hard.state,
    });
    expect(restored.catalogHash).toBe(hard.catalogHash);
  });

  test('get_run_config publishes difficultyEvidence for the active tier', async () => {
    for (const [tier, shock] of [
      ['standard', 1],
      ['hard', 1.5],
      ['stress', 2.5],
    ] as const) {
      const run = await createRun({
        seed: `difficulty-wiring-${tier}`,
        difficulty: tier,
      });
      const session = createSession(run);
      const result = await invokeTool(session, 'get_run_config', {});
      expect(result.code).toBe('OK');
      const data = result.data as {
        difficultyEvidence: { tier: string; shockFrequencyMultiplier: number };
      };
      expect(data.difficultyEvidence.tier).toBe(tier);
      expect(data.difficultyEvidence.shockFrequencyMultiplier).toBe(shock);
      expect(difficultyEvidence(tier).shockFrequencyMultiplier).toBe(shock);
      const config = difficultyRunConfig(tier);
      if (tier === 'standard') {
        expect(config.shockFrequencyMultiplier).toBe(1);
      } else {
        expect(config.shockFrequencyMultiplier).toBeUndefined();
      }
    }
  });

  test('stance separability evidence carries the persona falsification verdict', async () => {
    const report = await collectStanceSeparabilityEvidence({
      seed: 'difficulty-wiring-stance',
      days: 1,
      stances: ['baseline', 'helper'],
      personas: ['baseline', 'scout'],
    });
    expect(report.falsification).toBeDefined();
    expect(report.falsification?.samples).toBe(report.samples);
    expect(report.falsification?.separabilityPct).toBe(report.separabilityPct);
    expect(report.falsification?.falsifiable).toBe(
      report.separable &&
        (report.falsification?.evaluatedClaims ?? 0) > 0 &&
        report.falsification?.unevaluatedClaims === 0 &&
        report.falsification?.falsifiedClaims === 0,
    );
  }, 240_000);
});
