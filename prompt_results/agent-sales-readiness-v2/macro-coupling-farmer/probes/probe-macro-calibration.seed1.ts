/**
 * Fixed-seed (seed 1) calibration probe.
 * Compares the FSA calibrated reference prices with the market profile base
 * the macro coupling actually uses. Imported statically so the live-path
 * caller audit can cite the same live module state.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { commodityReferenceMovePct } from '../../../../src/farmbench/engine/input-market.ts';
import { FSA_CALIBRATED_REFERENCE_CENTS } from '../../../../src/farmbench/engine/calibrated-finance.ts';
import { marketCrop } from '../../../../src/farmbench/engine/markets.ts';

const run = await createRun({ seed: '1' });
const profiles = run.state.market?.priceProfiles ?? {};
const crops = ['corn', 'soybean', 'winter_wheat', 'oats'] as const;
const rows = crops.map((crop) => {
  const base = profiles[marketCrop(crop)]?.basePriceCents ?? null;
  const fsa = FSA_CALIBRATED_REFERENCE_CENTS[crop];
  return {
    crop, couplingBasePriceCents: base, fsaReferenceCents: fsa,
    baselineDeltaPct: base === null ? null : Math.round(((base - fsa) / fsa) * 10000) / 100,
  };
});
const out = {
  couplingBaselineSource: 'state.market.priceProfiles[crop].basePriceCents (catalog crop base_price)',
  fsaReferenceUsedByCoupling: false,
  rows,
  demonstration: {
    cornPrice475CouplingMovePct: Math.round(commodityReferenceMovePct(475, profiles.corn?.basePriceCents ?? 0) * 100) / 100,
    cornPrice475FsaMovePct: Math.round(commodityReferenceMovePct(475, FSA_CALIBRATED_REFERENCE_CENTS.corn) * 100) / 100,
  },
};
console.log(JSON.stringify(out, null, 2));
