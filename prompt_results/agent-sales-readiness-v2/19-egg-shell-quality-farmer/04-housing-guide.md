# Stage 4 — Housing guide

**Question:** find live callers of `HOUSING_GUIDE_MATRIX` and
`eggPremiumMultiplierFor`; does guide compliance pay?

## What the source shows

- `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` publishes per-kind feed, egg premium, welfare points, mortality and cost bands; `#eggPremiumMultiplierFor(kind)` is the single accessor.
- Callers:
  - `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier`
    (used at line ~1215 in settlement) resolves the herd's housing kind and
    returns `eggPremiumMultiplierFor('freerange')` or `('confinement')`;
  - `src/farmbench/engine/grazing.ts#RANGE_EGG_PREMIUM_PCT` is defined as
    `eggPremiumMultiplierFor('freerange') - 1` and applied to pasture egg value at
    line ~1055;
  - the housing readout (`getHousingGuide`) lists the matrix for the agent.

## Verdict

**Works.** The guide premium is not paper-only: it reaches both the product sale and the pasture egg accrual.

## Evidence

Source-verified: `engine/housing.ts#HOUSING_GUIDE_MATRIX`,
`#eggPremiumMultiplierFor`, `engine/grazing.ts#RANGE_EGG_PREMIUM_PCT`,
`tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier`.
