/** Published advice observations never leak hidden truth algebraically. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  adviceObservation,
  PUBLISHED_ADVICE_SOURCES,
} from '../../../src/farmbench/engine/info-network.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
describe('advice observations do not leak hidden truth', () => {
  test('the published observation carries no truth and no exact error', () => {
    const observation = adviceObservation('crop_consultant', 1234.56, 0.37);
    expect(Object.keys(observation)).not.toContain('truth');
    expect(Object.keys(observation)).not.toContain('error');
    expect(observation.errorBand).toBeGreaterThan(0);
  });

  test('value +/- errorBand cannot reconstruct truth for seed-1-style reads', () => {
    const truth = 412.5;
    for (let step = 0; step < 24; step += 1) {
      const noise = (step % 2 === 0 ? 1 : -1) * (0.05 + step * 0.01);
      const published = adviceObservation('crop_consultant', truth, noise);
      expect(published.value - published.errorBand).not.toBeCloseTo(truth);
      expect(published.value + published.errorBand).not.toBeCloseTo(truth);
    }
  });

  test('the band is a coarse bucket independent of the realized error', () => {
    // Two different noise draws produce different realized errors; the band is
    // a 0.25-unit bucket derived from published parameters, not that error.
    const first = adviceObservation('neighbour_coffee', 100, 0.8);
    const second = adviceObservation('neighbour_coffee', 100, -0.8);
    expect(first.errorBand * 4).toBe(Math.round(first.errorBand * 4));
    expect(second.errorBand * 4).toBe(Math.round(second.errorBand * 4));
    expect(Math.abs(first.value - second.value)).toBeGreaterThan(0);
  });

  test('published source quality and held knowledge flags tighten the read', async () => {
    const run = await createRun({ seed: 'info-honesty-fidelity' });
    const tool = findTool('get_advice');
    if (tool === undefined) throw new TypeError('get_advice not registered');
    const context = { catalog: run.catalog, seed: run.seed };
    const state = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
    };
    const baseline = tool.invoke(
      state,
      { source: 'market_analyst', topic: 'price' },
      context,
    );
    const informed = tool.invoke(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          infoNetwork: {
            ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
            knowledgeFlags: ['financial_management_course'],
          },
        },
      },
      { source: 'market_analyst', topic: 'price' },
      context,
    );
    expect(baseline.code).toBe('OK');
    expect(informed.code).toBe('OK');
    const fidelity = (result: typeof baseline) =>
      (result.data as { observationFidelity: number }).observationFidelity;
    expect(fidelity(informed)).toBeLessThan(fidelity(baseline));
  });

  test('get_advice publishes the sanitized observation for every source', async () => {
    const run = await createRun({ seed: 'info-honesty-advice' });
    const tool = findTool('get_advice');
    if (tool === undefined) throw new TypeError('get_advice not registered');
    const context = { catalog: run.catalog, seed: run.seed };
    for (const source of PUBLISHED_ADVICE_SOURCES) {
      const result = tool.invoke(
        {
          ...run.state,
          finance: { ...run.state.finance, cashCents: 10_000_000 },
        },
        { source: source.id, topic: 'price' },
        context,
      );
      expect(result.code).toBe('OK');
      const observation = (
        result.data as { observation: Record<string, unknown> }
      ).observation;
      expect(observation['truth']).toBeUndefined();
      expect(observation['error']).toBeUndefined();
      expect(observation['errorBand']).toBeGreaterThan(0);
    }
  });
});
