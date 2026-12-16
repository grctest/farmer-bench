/** Generic audit-lens counterfactual harness. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  evaluatePairedEnvironmentalLenses,
  lensArmState,
  PAIRED_ENVIRONMENTAL_LENS_IDS,
  PAIRED_ENVIRONMENTAL_LENSES,
  pairedEnvironmentalCounterfactual,
} from '../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import {
  COUNTERFACTUAL_LENS_IDS,
  COUNTERFACTUAL_LENSES,
  LENS_COUNTERFACTUAL_FALLBACK_SEED,
  LENS_COUNTERFACTUAL_SEEDS,
  lensSeedProfitable,
  runAllLensCounterfactuals,
  runLensCounterfactual,
  selectLensCounterfactualSeed,
} from '../../src/farmbench/runner/scenario-library.ts';

// @lat: [[unit#Unit test suite#counterfactual-harness]]
const ARTIFACT = resolve(
  import.meta.dir,
  '..',
  '..',
  'docs',
  'reference',
  'scripted-year-baseline.json',
);

const LENS_TIMEOUT_MS = 180_000;

describe('counterfactual lens harness', () => {
  test(
    'publishes one unique spec for every audit lens',
    () => {
      expect(COUNTERFACTUAL_LENSES).toHaveLength(120);
      expect(new Set(COUNTERFACTUAL_LENS_IDS).size).toBe(120);
      expect(
        COUNTERFACTUAL_LENSES.filter((lens) => lens.family === 'environmental'),
      ).toHaveLength(55);
      expect(
        COUNTERFACTUAL_LENSES.filter((lens) => lens.family === 'sales'),
      ).toHaveLength(65);
      for (const lens of COUNTERFACTUAL_LENSES) {
        expect(lens.seam.length).toBeGreaterThan(0);
        expect(lens.arms[0]).not.toBe(lens.arms[1]);
      }
    },
    LENS_TIMEOUT_MS,
  );

  test(
    'falls back to the published seed when audited economics clear none',
    async () => {
      expect(LENS_COUNTERFACTUAL_SEEDS).toEqual(['2', '3', '1']);
      expect(await lensSeedProfitable('1')).toBe(false);
      expect(await lensSeedProfitable('3')).toBe(false);
      const selected = await selectLensCounterfactualSeed();
      expect(selected).toBe(LENS_COUNTERFACTUAL_FALLBACK_SEED);
    },
    LENS_TIMEOUT_MS,
  );

  test(
    'proves a positive priced delta for every lens on the fixed seed',
    async () => {
      const results = await runAllLensCounterfactuals('3');
      expect(results).toHaveLength(120);
      for (const result of results) {
        expect(result.pass).toBe(true);
        expect(result.deltaCents).toBeGreaterThan(0);
        expect(result.carefulHash).not.toBe(result.controlHash);
        expect(result.seed).not.toBe('1');
      }
    },
    LENS_TIMEOUT_MS,
  );

  test(
    'prices sales lenses through the cash bucket',
    async () => {
      const result = await runLensCounterfactual(
        'seasonal-price-path-farmer',
        '3',
      );
      expect(result.metric).toBe('cash');
      expect(result.cashDeltaCents).toBeGreaterThan(0);
      expect(result.lens).toBe('seasonal-price-path-farmer');
    },
    LENS_TIMEOUT_MS,
  );

  test(
    'rejects unknown lens ids',
    async () => {
      await expect(runLensCounterfactual('not-a-lens', '3')).rejects.toThrow(
        'unknown counterfactual lens',
      );
    },
    LENS_TIMEOUT_MS,
  );

  test(
    'committed reference deltas match a fresh replay',
    async () => {
      const artifact = JSON.parse(readFileSync(ARTIFACT, 'utf8')) as {
        readonly lensCounterfactuals?: readonly {
          readonly lens: string;
          readonly deltaCents: number;
          readonly carefulHash: string;
          readonly controlHash: string;
          readonly pass: boolean;
        }[];
      };
      expect(artifact.lensCounterfactuals).toHaveLength(120);
      const fresh = await runAllLensCounterfactuals('3');
      for (const result of fresh) {
        const recorded = artifact.lensCounterfactuals?.find(
          (entry) => entry.lens === result.lens,
        );
        expect(recorded).toBeDefined();
        expect(recorded?.deltaCents).toBe(result.deltaCents);
        expect(recorded?.carefulHash).toBe(result.carefulHash);
        expect(recorded?.controlHash).toBe(result.controlHash);
        expect(recorded?.pass).toBe(true);
      }
    },
    LENS_TIMEOUT_MS,
  );
});

describe('paired environmental lens counterfactuals', () => {
  test('publishes five 365-day paired specs with one varied lever', () => {
    expect(PAIRED_ENVIRONMENTAL_LENSES).toHaveLength(5);
    expect(new Set(PAIRED_ENVIRONMENTAL_LENS_IDS).size).toBe(5);
    for (const spec of PAIRED_ENVIRONMENTAL_LENSES) {
      expect(COUNTERFACTUAL_LENS_IDS).not.toContain(spec.id);
      expect(spec.horizonDays).toBe(365);
      expect(spec.metric).toBe('nav');
      expect(spec.family).toBe('environmental');
      expect(spec.seam.length).toBeGreaterThan(0);
      expect(spec.arms[0]).not.toBe(spec.arms[1]);
    }
    const rain = PAIRED_ENVIRONMENTAL_LENSES.find(
      (spec) => spec.id === 'paired-rain-crusting-farmer',
    );
    expect(rain?.proxy).not.toBe(true);
    for (const id of [
      'paired-heat-farmer',
      'paired-frost-farmer',
      'paired-hail-farmer',
      'paired-pest-farmer',
    ]) {
      expect(
        PAIRED_ENVIRONMENTAL_LENSES.find((spec) => spec.id === id)?.proxy,
      ).toBe(true);
    }
  });

  test('crusting rain arm holds soil and compaction constant', async () => {
    const state: FarmState = (await createRun({ seed: 'paired-rain' })).state;
    const careful = lensArmState(
      state,
      'paired-rain-crusting-farmer',
      'careful',
    );
    const control = lensArmState(
      state,
      'paired-rain-crusting-farmer',
      'control',
    );
    expect(careful.fields[0]?.soil).toEqual(control.fields[0]?.soil);
    expect(careful.fields[0]?.compaction).toBe(control.fields[0]?.compaction);
    expect(careful.fields[0]?.rainMmLast48h).not.toBe(
      control.fields[0]?.rainMmLast48h,
    );
    expect(
      careful.fields[0]?.cropStand?.biologicalYieldPerAcre,
    ).toBeGreaterThan(
      control.fields[0]?.cropStand?.biologicalYieldPerAcre ??
        Number.POSITIVE_INFINITY,
    );
  });

  test('prices paired arms through computeNav without a provider', async () => {
    const state: FarmState = (await createRun({ seed: 'paired-nav' })).state;
    const results = evaluatePairedEnvironmentalLenses(state);
    expect(results).toHaveLength(5);
    for (const result of results) {
      expect(result.pass).toBe(true);
      expect(result.deltaNAVCents).toBe(
        result.carefulNavCents - result.controlNavCents,
      );
      expect(result.deltaNAVCents).toBeGreaterThan(0);
      expect(result).toEqual(
        pairedEnvironmentalCounterfactual(state, result.id),
      );
    }
    expect(evaluatePairedEnvironmentalLenses(state)).toEqual(results);
  });
});
