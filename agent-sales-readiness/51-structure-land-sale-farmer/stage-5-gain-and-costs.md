# Stage 5 — Gain and costs

The persona expects `parcelCapitalGainCents` and `parcelClosingCostsCents` to determine the net cash from a land sale. **Only half of that is true, and neither on the sale side.** Closing costs are real but debit cash only on the *purchase*; the capital-gain helper has a live caller but its result is used for a memo string and result data, while the posted gain is a separate inline computation from the same caller-controlled inputs. Net sale cash is simply the caller's `salePriceCents`.

## What works

- `parcelClosingCostsCents(priceCents)` is defined at `src/farmbench/engine/parcel-transfers.ts:28-33` (2% of price, `PARCEL_CLOSING_COST_PCT` at `:13`), validates a non-negative safe integer, and rounds once.
- Its single production caller is `buy_land` at `src/farmbench/tools/registry/leases.ts:214`; the result feeds `totalCents` (`:215`), the ledger `land` debit and `cash` credit (`:226-242`), and the recomputed `finance.cashCents` (`:254`). So purchase net cash is genuinely reduced by closing costs.
- `parcelCapitalGainCents(salePrice, basis)` is defined at `parcel-transfers.ts:36-47` and returns `max(0, salePrice - basis)`; its single production caller is `sell_land` at `leases.ts:361-364`, and the value is echoed in the ledger memo (`:370`) and `data.capitalGainCents` (`:414`). Unit coverage exists at `tests/unit/runner/parcel-transfers.test.ts:30-32,142`.
- `sell_land` also posts an `other_income` credit for a positive realized gain (`leases.ts:382-390`), so a gain does reach the ledger — but from a different variable than the documented helper.

## What is broken or missing for an AI agent

- **F-03 — capital gain is advisory/cosmetic.** `capitalGainCents` is never used to post an entry; the posted amount is `realizedGainCents = salePriceCents - Math.min(costBasisCents, salePriceCents)` computed inline at `leases.ts:365-366`. The helper and the inline value coincide for `salePrice >= basis`, but only the inline one settles. A documentation reader who expects `parcelCapitalGainCents` to drive cash (as [[lat.md/land-water#Parcels and ownership]] states) is misled.
- **F-03 — no sale-side closing costs.** The sale ledger at `leases.ts:367-392` contains cash/land/other_income only; `parcelClosingCostsCents` is never applied to proceeds, so "net cash" equals gross price and is systematically overstated relative to the buy-side convention.
- **F-04 — both inputs are caller-controlled.** `salePriceCents` and `costBasisCents` come from the invocation (`leases.ts:333-360`), and the fallback schema publishes them (`input-schema-fallbacks.json`, `tools.sell_land`). Setting a high sale price and low basis mints `other_income` and cash with no engine quote check; setting a high basis merely suppresses the displayed gain.
- **No grade/premium/haircut path here.** Unlike grain settlement, which uses a live grade discount (`src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, [[lat.md/marketing-channels#Elevator and freight]]), land sale has no condition, premium or haircut input reaching cash — `state.structures` are untouched and no buyer standing field is adjusted.

## How to fix

- Compute a single engine-quoted sale price and cost basis from state/catalog, ignore caller overrides, and use `parcelCapitalGainCents(quote, basis)` as the **posted** gain (remove the duplicate `realizedGainCents` at `:365-366` or make it call the helper).
- Deduct a published sale closing-cost rate using `parcelClosingCostsCents(quote)` (or a distinct `PARCEL_SALE_CLOSING_COST_PCT`) from cash proceeds and include it in `data` as a reconciliation line.
- Add a regression test asserting that a caller-supplied `salePriceCents` is ignored, that cash delta equals `quote - saleClosingCosts`, and that `other_income` equals the helper's capital gain.

## Evidence

Source-verified: `parcel-transfers.ts:13,28-33,36-47`; `leases.ts:214-215,226-242,254,333-366,367-392,414`; `tests/unit/runner/parcel-transfers.test.ts:30-32,142`; `input-schema-fallbacks.json` (`tools.sell_land`); `market-sale-paths.ts#gradeDiscountFromPriceCents`. No live sale occurred in the seed-1 probe, so the cash effects are traced from the ledger construction rather than observed. [[lat.md/land-water#Parcels and ownership]]
