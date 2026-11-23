# Stage 3 — Premium constants

The suspected dead seam is not dead: both published constants are consumed by live payments. `MALTING_PREMIUM_CENTS_PER_BU = 150` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` (`src/farmbench/engine/market-sale-paths.ts:194-196`) are added to and subtracted from the engine-derived quote in `settle_specialty_contract` and `settle_elevator`, then posted to cash. The inconsistency is that `sell_spot` — a third public grain-sale route — prices the same malting lot from its settled value and grade but never applies the 150¢/bu contract premium, so the strategy's edge depends on which sale tool the agent picks.

## What works

- `maltingBarleySettlementCents` (`src/farmbench/engine/specialty-contracts.ts:312-333`) pays `quantity * contractPriceCents` when `specsMet` and `quantity * max(0, feedPriceCents - discountCents)` otherwise; it is a spec-driven two-price function, not a flat price.
- `settle_specialty_contract` sets `contractPrice = price + MALTING_PREMIUM_CENTS_PER_BU` and `feedPrice = max(1, price - MALTING_FEED_DISCOUNT_CENTS_PER_BU)` from the engine quote (`src/farmbench/tools/registry/markets-specialty.ts:905-916`) and posts the result through `postSpecialtySettlement` (`:917-947`).
- `settle_elevator` computes `maltingRevenue` with the same constants for `cropId === 'barley'` and `grade in {malting, feed}`, then folds it back into the per-bushel `price` passed to `sellSpotLot` (`src/farmbench/tools/registry/logistics.ts:801-827,858-869`). [[lat.md/marketing-channels#Elevator and freight]]
- Grade haircuts reinforce the split: `GRADE_DISCOUNTS.malting = 0` vs `feed = 0.12` (`market-sale-paths.ts:22-37`); `GRADE_MULTIPLIERS` also separates malting 1.15 from feed 0.85 (`:199-221`). [[lat.md/events-markets#Markets and prices]]
- Committed test evidence: `tests/unit/tools/wave-b-premiums.test.ts:137-220` asserts the reported malting price exceeds the feed price and that cash delta equals reported `payableCents` for both outcomes.

## What is broken or missing for an AI agent

- **`sell_spot` omits the contract premium.** Its price is only `settledLotPriceCents(...)` × certification premium (`src/farmbench/tools/registry/markets.ts:440-480`) before `sellSpotLot` (`:515-538`); no `MALTING_PREMIUM_CENTS_PER_BU` is applied. An agent that sells a malting lot with `sell_spot` forfeits the 150¢/bu edge the persona is built around.
- The base quote already embeds the harvest `maltingFactor` (1.00–1.08) in `valueCentsPerUnit` (`crop-completion.ts:1081-1089,1116-1118`) and the grade floor (`market-sale-paths.ts:162-183`), so adding 150¢/bu on top stacks two quality uplifts. There is no calibration band published for the combined malting price ([[lat.md/validity#Calibration and performance]]).
- `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` are re-exported by `src/farmbench/public/engine.ts:620` and `src/farmbench/public/engine-finance.ts:243`; these are exports, not payment callers, and should not be mistaken for additional wiring.

## How to fix

- Centralise grain premium/discount application in one engine function called by `sell_spot`, `settle_elevator` and `settle_specialty_contract`, so the same malting lot cannot pay three different prices.
- Decide and document whether the harvest `maltingFactor` and the additive 150¢/bu are both intended; if so, add a calibration band and a fixed-seed assertion that in-spec cash exceeds out-of-spec cash by a bounded amount.
- Keep `ignoredArgs` reporting for any premium argument the agent passes on `sell_spot`, mirroring the specialty tool.

## Evidence

Source-verified: `market-sale-paths.ts:22-37,139-221`; `specialty-contracts.ts:312-333`; `markets-specialty.ts:905-947`; `logistics.ts:801-827,858-869`; `markets.ts:440-480,515-538`; `crop-completion.ts:1081-1118`; `public/engine.ts:620`; `public/engine-finance.ts:243`; `tests/unit/tools/wave-b-premiums.test.ts:137-220`. Probe: seed-1 run sold one corn lot via the scripted driver, not malting.
