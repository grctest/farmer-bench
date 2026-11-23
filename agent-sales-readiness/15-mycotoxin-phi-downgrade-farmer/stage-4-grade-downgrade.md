# Stage 4 — Grade downgrade

Does `GRADE_DISCOUNTS` actually make a downgraded lot pay less? **For the graded market quote, yes.** `sample` is a 15% haircut, `qualityAdjustedPriceCents` applies it, and the live `settledLotPriceCents` path feeds `sell_spot`, elevator hauling, direct/specialty channels and forward settlement. The one caveat worth an agent's suspicion: a lot whose booked `valueCentsPerUnit` exceeds the current market quote is treated as carrying a premium signal and can settle above the haircut, so the downgrade is not guaranteed to bite for every lot.

## What works

- `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) covers every emitted grade: `sample: 0.15`, `high moisture: 0.12`, `feed: 0.12`, `smoke_damaged: 0.35`, `C: 0.28`, `processing: 0.6`, `US No. 1: 0`; unknown grades fall back to `DEFAULT_GRADE_DISCOUNT = 0.05` (`:39-45`). [[lat.md/marketing-channels#Elevator and freight]]
- `qualityAdjustedPriceCents` (`:61-69`) returns `round(price · (1 − rate))`; `gradeDiscountFromPriceCents` (`:48-54`) and its alias `gradeDiscountCents` (`:56-57`) give the cents form. Note `src/farmbench/engine/elevator.ts:267` still publishes a *legacy* `gradeDiscountCents` table lookup — [[lat.md/marketing-channels#Elevator and freight]] correctly says the live path is the rate-based `market-sale-paths` helper.
- `settledLotPriceCents` (`:109-192`) computes `gradeAdjustedMarketPriceCents` and uses it as both floor and fallback. It has real callers in every sell tool: `sell_spot` (`src/farmbench/tools/registry/markets.ts:440-473`), `settle_elevator`/haul (`registry/logistics.ts:728+`), `sell_direct` (`registry/market-channels.ts:523`), specialty settlement (`registry/markets-specialty.ts:744`), and engine forward settlement (`src/farmbench/engine/marketing-contracts.ts:784-788`). [[lat.md/events-markets#Markets and prices]]
- Livestock product grades take a parallel route: `GRADE_MULTIPLIERS['sample'] = 0.6` (`market-sale-paths.ts:200-214`) and `gradeMultiplier` (`:216-221`) is folded into `lotQualityMultiplier` before the catalog price is applied (`src/farmbench/tools/livestock/registry-livestock-sales.ts:231-254`). [[lat.md/tool-catalog#Markets and logistics]]
- `sellSpotLot` (`src/farmbench/engine/markets.ts:376-465`) posts the graded price to cash or receivables and decrements the *same* lot id, so the haircut reaches the ledger, not just an observation (stage 8). [[lat.md/validity-evidence#Baselines]] records that `sell_spot` now settles the explicitly graded lot by id.

## What is broken or missing for an AI agent

- **F-04 — the grade haircut can be bypassed for high-book-value lots.** In `settledLotPriceCents` (`:139-183`), `explicitPerUnit = lot.valueCentsPerUnit` is authoritative. `premiumSignalled` is true when `explicitPerUnit > marketPrice` (`:165-169`); in that case the returned price is `max(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (`:170-178`) — the 15% `sample` haircut no longer caps the price. Crop harvest lots always carry `valueCentsPerUnit = crop.base_price.amount_cents · settledValueFactor` (`src/farmbench/engine/crop-completion.ts:1102-1104`), so a downgraded lot booked above the current quote can escape its dockage.
- **`mycotoxinRiskIndex` downgrades are redundant in practice** (stage 3): the `sample` grade it produces is unreachable within the wet-holding window, so most `sample` lots in a real run come from PHI (stage 2) or cracked grain (`crop-completion.ts:1076`), not from wet holding.
- **No pre-sale grade preview** (stage 1): the agent cannot see `GRADE_DISCOUNTS['sample']` applied to a concrete lot before calling `sell_spot`, so it cannot choose lot/quote timing on penalty size. [[lat.md/validity#Calibration and performance]] notes these bands are provisional.

## How to fix

- Make the grade haircut unconditional for discount grades: in `settledLotPriceCents`, cap `settledValueCentsPerUnit` by `gradeAdjustedMarketPriceCents` whenever `gradeDiscountRate(grade) > 0`, regardless of `explicitPerUnit > marketPrice`; reserve the premium escape for explicit premium grades/factors only. Add a regression test that a `sample` lot with a booked value above the quote still settles at the 15%-discounted quote.
- Publish the engine grade-adjusted quote for each graded lot in `buildObservation` so the agent can see the penalty before selling, and add the `sell_spot` enabling opportunity (stage 1 fix).

## Evidence

Source-verified: `market-sale-paths.ts:22-69,101-221`; `markets.ts:440-473`; `logistics.ts:728+`; `market-channels.ts:523`; `markets-specialty.ts:744`; `marketing-contracts.ts:784-788`; `markets.ts:376-465` (engine); `crop-completion.ts:1076,1090-1104`; `elevator.ts:267`. One seed-1 driver run posted a real NAV (folder README), but it does not isolate a downgraded-lot settlement, so the haircut evidence is source + callers, not a fabricated probe.
