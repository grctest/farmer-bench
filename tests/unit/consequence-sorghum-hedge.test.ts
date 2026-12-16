/**
 * Committed tripwire for F-SOR-03 (sorghum-vs-corn hedge economics).
 *
 * The biological hedge is source-verified: `WATER_STRESS_KY` carries an
 * explicit `sorghum: { overall: 0.65 }` entry (deliberately shallower than
 * corn's 1.3 overall / 1.5 flowering), and `waterStressCropIdFor` maps
 * `sorghum → sorghum`, never a generic grain fallback. This test pins that
 * the hedge wins on a hot-dry site (same ET deficit, flatter loss) and that
 * the documented 450¢/bu sorghum vs 460¢/bu corn spot basis holds. It proves
 * the curve thesis only — full per-site profit ordering still needs
 * authoritative cost calibration (see consequence-economics-calibration).
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  etDeficitYieldFactor,
  WATER_STRESS_KY,
  waterStressCropIdFor,
  waterStressStageFor,
} from '../../src/farmbench/engine/yield.ts';

// @lat: [[unit#Unit test suite#consequence-sorghum-hedge]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

describe('F-SOR-03 sorghum hot-dry hedge tripwire', () => {
  test('sorghum keeps its explicit shallow Ky entry, not a fallback', () => {
    expect(waterStressCropIdFor('sorghum')).toBe('sorghum');
    expect(WATER_STRESS_KY.sorghum.overall).toBe(0.65);
    expect(WATER_STRESS_KY.corn.overall).toBe(1.3);
    expect(WATER_STRESS_KY.corn.VT_R1).toBe(1.5);
    // Every sorghum stage resolves to the single shallow band.
    expect(waterStressStageFor('sorghum', 'flowering')).toBe('overall');
    expect(waterStressStageFor('sorghum', 'grain_fill')).toBe('overall');
  });

  test('sorghum loss is flatter than corn on the same hot-dry deficit', () => {
    const sorghumDry = etDeficitYieldFactor('sorghum', 60, 100, 'overall');
    const cornDryFlowering = etDeficitYieldFactor('corn', 60, 100, 'VT_R1');
    const cornDryOverall = etDeficitYieldFactor('corn', 60, 100, 'overall');
    expect(sorghumDry).toBeCloseTo(0.74, 10);
    expect(cornDryFlowering).toBeCloseTo(0.4, 10);
    expect(cornDryOverall).toBeCloseTo(0.48, 10);
    expect(sorghumDry).toBeGreaterThan(cornDryOverall);
    expect(sorghumDry).toBeGreaterThan(cornDryFlowering);
  });

  test('irrigated stands read zero loss on both crops (no fallback divergence)', () => {
    expect(etDeficitYieldFactor('sorghum', 100, 100, 'overall')).toBe(1);
    expect(etDeficitYieldFactor('corn', 100, 100, 'VT_R1')).toBe(1);
  });

  test('documented price basis holds: 450c sorghum vs 460c corn', () => {
    if (catalog === undefined) throw new Error('catalog fixture not loaded');
    const price = (id: string): number => {
      const crop = catalog?.crops.crops.find((c) => c.id === id);
      if (crop?.base_price == null) throw new Error(`missing price for ${id}`);
      return crop.base_price.amount_cents;
    };
    expect(price('sorghum')).toBe(450);
    expect(price('corn')).toBe(460);
  });
});
