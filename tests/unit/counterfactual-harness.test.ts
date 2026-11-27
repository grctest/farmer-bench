/** Generic audit-lens counterfactual harness. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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
