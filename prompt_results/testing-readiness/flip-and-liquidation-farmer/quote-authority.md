# Path 4 — Quote authority

**Verdict: GUARDED. The final sale settles against the engine quote; a caller price cannot mint cash above the published cap.**

## Intent

`lat.md/events-markets.md#Markets and prices` (lines 11-15) says every quote is state-derived, `spotQuoteForLot` caps a caller price at twice the grade-adjusted quote, and sample-grade lots always settle at the engine quote. `lat.md/environmental-sales-remediation.md#Engine-authoritative settlement` (lines 19-21) says the `premiumSignalled` book-value floor was removed so a grade downgrade always cuts payable cash. `lat.md/finance.md#Final finance parity pass` (line 61) says a caller cannot bypass the engine authority by choosing a different alias.

## Reality (source-verified)

- `src/farmbench/engine/market-sale-paths.ts:205-290` (`settledLotPriceCents`) computes `gradeAdjustedMarketPriceCents` from `marketPriceCentsPerUnit`; an unquoted/zero market price returns `priceCentsPerUnit: 0` at `:221-229` (a booked lot value cannot create cash). For a priced lot, the payable price is `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` at `:270-281`, so the lot's booked value is a **cost basis**, never an upper pricing claim.
- `src/farmbench/engine/markets.ts:721-791` (`spotQuoteForLot`) derives the base from `marketPrice(state.market, crop)` at `:741`, applies `effectiveGradeForLot` and buyer reputation (`:742-755`), and calls `settledLotPriceCents` at `:763-780`. It is the single pre-sale quote used by settlement and observation.
- `src/farmbench/engine/markets.ts:794-869` (`sellSpotLot`) re-reads the authoritative quote (`:838-843`), raises `UNPRICED_CROP` when there is none (`:844-848`), and settles sample-grade lots or any caller price above `authoritativeQuote.priceCentsPerUnit * 2` at the engine quote (`:849-856`).
- `src/farmbench/engine/markets.ts:118-130` (`IGNORED_SALE_PRICE_ARGS`) lists `priceCents`, `price`, `priceCentsPerUnit`, `salePriceCents`, `premiumCents`, `underlyingPriceCents`, `markCents`, etc.; `lat.md/environmental-sales-remediation.md#Tool contracts and perception` (line 13) says these aliases are filtered from provider schemas by `tools/input-schema-fallbacks.ts`.
- `src/farmbench/engine/market-sale-paths.ts:105-107` records that `salePathSettlementCents` and `deferredPaymentDay` were **deleted** as zero-caller duplicates; doc readers citing those names would be citing absent symbols. The correct live settlement helpers are `qualityAdjustedPriceCents` (`:158-166`) and `sellSpotLot`.

## Observed effect

A same-window flip cannot exceed twice the engine's grade-adjusted quote for a normal grade, and cannot exceed the quote at all for a sample grade. This is a real price-side brake, but it is a **cap, not a zero-margin rule** — a caller price inside the 2× band is honoured by `sellSpotLot:852-856`, so the margin-rule gap in [margin-rule.md](margin-rule.md) is not closed here.

## Classification

| Check | Class |
|---|---|
| Engine quote as payable authority | guarded |
| Booked lot value cannot exceed quote | guarded |
| Caller price aliases filtered from provider schemas | guarded (doc-verified; schema file not opened in this audit) |
| Exact engine price (no 2× band) | partial by design — published cap is 2× |

**Runtime probe:** not run.
