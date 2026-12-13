# Stage 6 - Public sale: is the engine-derived quality price authoritative?

## What the loop needs

The spot-sale tool must price the lot from engine state - grade, test weight-derived grade, protein band - and ignore any caller price.

## Source trace

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot`): resolves `settledLotPriceCents` with `lotQualityPricingInputs` (protein included), `grade: spotGrade`, `marketPriceCentsPerUnit: unitPrice`, and passes `priceIsStateDerived = true` to `sellSpotLot` (lines 751-779).
- `src/farmbench/engine/markets.ts#sellSpotLot`: `settlementPriceCents = effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived ? authoritativePriceCents : priceCentsPerUnit` (lines 1031-1038); a caller price never settles when not state-derived.
- `settle_elevator` (`logistics.ts:1589-1591`, `2089-2094`) accepts `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` but returns them in `ignoredArgs`.

## What works

- Caller-supplied prices are rejected/ignored on every grain sale path; the engine quote (with grade and protein-driven refusal) is authoritative.
- The lot's protein is carried through `lotQualityPricingInputs` into the refusal matrix, so a high-protein malting lot cannot be sold as malting after a failed spec.

## What is broken or missing

- The spot path never applies a positive protein/test-weight premium beyond grade (Stage 5), so "authoritative" here means authoritative *downside* only.
- The observation quote (`spotQuoteForLot`) does not carry the same `stateDerivedValueFactor` flag the tool passes, so the displayed quote and the tool's payable price can differ by the up-to-1.2 value factor (F-16-04).

## Fix

Use one pricing entry point for observation and sale (pass the same flags), and decide whether the malting premium belongs in it.
