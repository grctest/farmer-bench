# Quote authority — flip-and-liquidation farmer

审计路径 4: the final spot sale must use the engine quote, not a caller price.

## Intent (lat.md)

`lat.md/events-markets.md#Markets and prices` defines the engine quote as authoritative for settlement. `lat.md/environmental-sales-remediation.md#Engine-authoritative settlement` and `lat.md/scoring.md#NAV and outcomes` tie the quote to graded lot value.

## Current source

- `src/farmbench/engine/markets.ts:721-791` — `spotQuoteForLot` derives price from `marketPrice` + `effectiveGradeForLot` through `settledLotPriceCents`; a lot's booked `valueCents` can only reduce payable cash, never exceed the graded quote.
- `src/farmbench/engine/market-sale-paths.ts:205-290` — `settledLotPriceCents` returns 0 for an unquoted/sample-ineligible quote (`:221-229`) and caps booked value with `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (`:270-276`, source `lot-value`).
- `src/farmbench/engine/markets.ts:838-856` — `sellSpotLot` refuses a zero quote with `UNPRICED_CROP`, always uses the engine quote for `sample` grade, but **accepts a caller price up to 2× the authoritative quote** for other grades (`maxSettlementPriceCents = quote * 2` at `:849`, applied at `:852-856`).
- `src/farmbench/engine-exploits` live probe `engine_elevator_caller_price` (`validity/engine-exploits.ts:142-175`) caps caller-funded elevator revenue at `market * 1.01` there, but that is a different outlet from `sellSpotLot`.

## Observed state / rejection codes / score effect

- **source-verified:** a caller `priceCentsPerUnit` between the quote and `2 × quote` is accepted verbatim by `sellSpotLot`; above `2 × quote` it is replaced by the engine quote. Sample grade always settles at the engine quote. Unquoted crop rejects with `UNPRICED_CROP`.
- **runtime-probed:** no direct `sellSpotLot` probe was executed (full dispatcher replay is blocked by transitive `bun:` imports under Node); the conclusion is source-verified.
- Score effect: a non-sample caller price under the 2× band can shift `cash` by up to ~2× the graded quote per unit, which flows into holding NAV and `profitCents`.

## Verdict

**PARTIAL — finding F-4 (LOW).** Engine quote authority is exact for sample grade and for prices above the cap, but the published 2× band is a caller-price allowance, not exact quote authority. This matches the design doc's "published band" if intentional; otherwise it is a finding.

## Fix (proposal only)

If exact quote authority is intended, replace `maxSettlementPriceCents = authoritativeQuote.priceCentsPerUnit * 2` at `src/farmbench/engine/markets.ts:849` with the quote itself and update `lat.md/events-markets.md#Markets and prices`. If the band is intentional, keep the code and add one sentence to that doc stating that non-sample spot sales honor caller prices up to 2× the graded quote. Keep the deletion note around `settledLotPriceCents` / `sellSpotLot` in `market-sale-paths.ts` current.

**Evidence:** source-verified.
