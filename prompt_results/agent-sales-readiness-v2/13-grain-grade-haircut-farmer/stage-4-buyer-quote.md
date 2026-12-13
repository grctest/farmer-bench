# Stage 4 - Buyer quote

Call `sell_spot`; confirm the engine-derived quote is authoritative and a
caller-supplied price is rejected.

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Spot sale tool | `sell_spot` with lot/product/quantity | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` |
| Quote | `spotQuoteForLot` grades the lot through `effectiveGradeForLot` | `src/farmbench/engine/markets.ts:852-905` |
| Caller price keys | rejected/echoed (`price`, `priceCents`, `pricePerKg`, ...) | `src/farmbench/runner/tool-validation.ts:69-91`, `src/farmbench/tools/input-schema-fallbacks.ts:770-780` |
| Grade attestation | caller `grade`/`moisturePct` labels are ignored and echoed | `src/farmbench/runner/tool-validation.ts:69-91` |
| Settlement price | `settledLotPriceCents` inside the payable price | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:626-660` |

## Trace

The sale price comes from the engine quote (market close, grade, standing),
and a caller-supplied price or grade label is echoed in `ignoredArgs` rather than honoured. The agent can choose the lot and channel but not the price.

## What works

- No caller mark or grade label reaches settlement.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
