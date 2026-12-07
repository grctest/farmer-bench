# Stage 2 - Beta table

Does `MACRO_COUPLING_BETAS` define real per-input betas, and is the energy leg
hard-coded to zero (the named suspect seam)?

**Verdict: Partially functional.** Real betas exist; the energy leg is inert.

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Beta table | fertilizer .35/.25, chemical .2/.15, diesel .1/.6, feed .45/.05 (commodity/energy) | `src/farmbench/engine/input-market.ts:59-66` |
| Energy use in quote | `betas.energy * energyMovePct`, default `energyMovePct = 0` | `input-market.ts:119-142` (default at `:123`) |
| Readout | returns `energyMovePct: 0` literally | `input-market.ts:69-83` (line `:81`) |
| Callers omit energy | input purchase | `input-market.ts:770-774` |
| | quote tool | `src/farmbench/tools/registry/market-input-quote.ts:93-97` |
| | machinery fuel | `src/farmbench/engine/machinery.ts:1355-1359` |
| Comment admits | "energy leg has no on-farm ticker yet and prices at 0" | `input-market.ts:94-98` |

## Trace

`MACRO_COUPLING_BETAS` is a complete two-factor table. `macroAdjustedUnitPriceCents`
multiplies `betas.commodity * commodityMovePct + betas.energy * energyMovePct`.
Since no caller ever passes an energy move, the second term is always zero, and
`macroCouplingReadout` publishes the energy beta next to a zero move.

## What works

- Betas are explicit, typed and consumed by a real formula.
- Commodity betas differ per index (feed highest, diesel lowest).

## What is broken

- The named seam is confirmed in effect: energy is hard-coded zero. Diesel, the
  most energy-exposed input (beta 0.6), receives none of it.

## Fix

Introduce an energy reference (fuel price index or diesel catalog price
deviation) and pass it as `energyMovePct` at all three call sites; until then
remove `betaEnergy` from the readout or label it unpriced.

## Evidence class

source-verified.
