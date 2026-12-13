# Stage 2 - Beta table

Does `MACRO_COUPLING_BETAS` define real per-input betas, and is the energy leg
hard-coded to zero?

**Verdict: Partially functional - betas are real values, the energy leg never applies.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Beta table | fertilizer `{commodity: 0.35, energy: 0.25}`, chemical `{0.2, 0.15}`, diesel `{0.1, 0.6}`, feed `{0.45, 0.05}` | `src/farmbench/engine/input-market.ts:59-66` |
| Energy consumption | `macroAdjustedUnitPriceCents` accepts `energyMovePct` and weights it by `betas.energy` | `src/farmbench/engine/input-market.ts:119-142` |
| Energy default | `energyMovePct = 0` | `src/farmbench/engine/input-market.ts:123` |
| Readout | returns literal `energyMovePct: 0` for every indexed product | `src/farmbench/engine/input-market.ts:76-83` |
| Callers | all three omit the argument | `src/farmbench/engine/input-market.ts:770-774`, `src/farmbench/tools/registry/market-input-quote.ts:91-95`, `src/farmbench/engine/machinery.ts:1518-1522` |
| Documentation | `energyMovePct: 0` published as current behaviour ("no energy ticker exists") | `lat.md/marketing-channels.md#Input market quote derivation#Product quote` |

## Trace

The table is not a stub: four indices carry non-zero commodity and energy
betas and the catalog's price-index manifest declares both `energy` and
`commodity` as correlated streams
(`src/farmbench/catalog/data/products/manifest.json`). The arithmetic in
`macroAdjustedUnitPriceCents` is correct and unit-tested
(`tests/unit/engine/input-macro-stockout.test.ts` "fertilizer quote co-moves
with the corn rally"). The defect is at the input boundary: no caller ever
supplies a non-zero energy move, so `betas.energy * 0` is always 0.

## What works

- Betas are real, typed constants, not placeholders.
- The commodity term is exercised by tests and by live callers.

## What is broken

- Half of every beta pair is dead. Diesel, the most energy-exposed input
  (energy beta 0.6, and the only product whose index is `diesel`), never
  responds to energy at all.

## Fix

Derive an energy move from a published energy reference (generator fuel price
index or diesel catalog price vs base) and pass it at every call site; then
`macroCouplingReadout` can report the same number it is applied with.

## Evidence class

source-verified.
