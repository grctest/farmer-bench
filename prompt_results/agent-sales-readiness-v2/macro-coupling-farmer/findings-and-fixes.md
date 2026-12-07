# Findings and fixes - macro-coupling farmer

Ranked by severity. No dispatcher probe was run (not authorized); runtime
outcomes are "not re-probed".

## MC-1 - Energy leg is inert: betas multiply a hard-coded zero (High)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts:69-83` (`macroCouplingReadout`
  returns `energyMovePct: 0`), `:119-142` (`macroAdjustedUnitPriceCents`,
  `energyMovePct = 0` default at `:123`), callers at `input-market.ts:770-774`,
  `src/farmbench/tools/registry/market-input-quote.ts:93-97`,
  `src/farmbench/engine/machinery.ts:1355-1359`.
- Why it matters: the advertised energy pass-through (diesel beta 0.6, chemical
  0.15, fertilizer 0.25) never applies. The readout publishes `betaEnergy`
  beside a zero move, which is materially misleading, and diesel - the most
  energy-exposed input - is half-wired.
- Exact fix: derive an energy move (fuel price index deviation or diesel catalog
  price vs base) and pass it as the fourth argument at every call site; have
  `macroCouplingReadout` return the real value or `null` (not 0) when unpriced.
- Positive regression: `macroAdjustedUnitPriceCents(1000,'diesel',0,10) >
  macroAdjustedUnitPriceCents(1000,'diesel',0,0)`.
- Negative regression: with `energyMovePct = 0` the quote is unchanged from
  today.

## MC-2 - Coupling baseline is not the calibrated reference (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts:762-769`,
  `src/farmbench/tools/registry/markets.ts:1897-1904`,
  `src/farmbench/engine/machinery.ts:1348-1354` use
  `priceProfiles['corn'].basePriceCents`; `FSA_CALIBRATED_REFERENCE_CENTS`
  (`src/farmbench/engine/calibrated-finance.ts:281`) is used only by
  `src/farmbench/engine/fsa.ts:103-104` and `src/farmbench/engine/programs.ts:286`.
- Why it matters: the macro move can disagree with the calibrated reference
  price the rest of the simulation uses for the same crop, so input cost and
  program economics are anchored differently.
- Exact fix: resolve the base via the calibrated table when present, else the
  profile base, in one shared helper used by all three callers.
- Positive regression: with a calibrated reference differing from the profile
  base, `commodityReferenceMovePct` uses the calibrated value.
- Negative regression: when absent, behaviour matches today.

## MC-3 - One corn benchmark drives every input index (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts:762-769` (always `'corn'`),
  `src/farmbench/tools/registry/markets.ts:1897-1904`,
  `src/farmbench/engine/machinery.ts:1348-1354`; betas at
  `input-market.ts:59-66`.
- Why it matters: feed (commodity beta 0.45) co-moves with corn rather than a
  feed commodity, and fertilizer co-moves with corn regardless of its own
  market. The beta is real but the reference is wrong for most indices.
- Exact fix: map each `priceIndexId` to a reference crop/commodity and use it in
  `commodityReferenceMovePct`, defaulting to corn.
- Positive regression: a soybean-only move changes the feed quote but not the
  fertilizer quote.
- Negative regression: with all crops equal to base, every move is 0.

## MC-4 - Readout can hide why the move is zero (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts:69-83`.
- Why it matters: `energyMovePct: 0` is indistinguishable from "energy reference
  unavailable"; agents cannot tell a real zero move from an unwired leg.
- Exact fix: return `null` (with a reason) when no energy reference exists.
- Positive regression: readout reports `null` today and a number once wired.
- Negative regression: a real zero move still reports `0`.

## Counts

Critical 0, High 1, Medium 2, Low 1.
