# Stage 5 — Residue coupling

The agent needs a public sale call that actually runs the residue/foreign-matter test and lets lineage change the outcome. For **livestock products** this works: `sell_product` calls `residueTestOutcome` with a `traceable` flag derived from lot metadata. There is no standalone residue-test tool, and processed finished goods bypass the test entirely despite `residueTestRequired('processed_*')` being true.

## What works

- `sell_product` is the public sale surface for livestock products: `src/farmbench/tools/registry/markets.ts:1035-1077` despatches finished goods first (`:1048-1077`), then non-crop catalog products to `sellLivestockProduct` (`markets.ts:1117-1124`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:148-152`) calls `residueTestOutcome` at `:270-281` with `productId`, stabilised `lotId`, `clock`, `withdrawalActive: matchingWithdrawalActive(...)` and `traceable: traceabilityComplete(testedLot)`.
- Lineage genuinely changes the outcome: `traceable === false` selects `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2` (`src/farmbench/engine/food-safety.ts:92,119-122`); a true value selects the 0% baseline. Residue draw and foreign-matter draw are seeded and keyed by `productId:lotId` (`:123-146`), so a given lot's result is deterministic under a fixed seed. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
- A failure is a real sale block: `RESIDUE_REJECTED` with a 30,000c fine post, a `recordViolation`, and `livestock_buyer` standing −10 (`registry-livestock-sales.ts:282-347`; fine constant `food-safety.ts:86`). On success the sale posts cash/ledger and `recordSaleReputation('processor', revenueCents)` (`:643-685`; `src/farmbench/engine/reputation.ts:154-161`).

## What is broken or missing for an AI agent

- **No standalone residue-test tool.** `residueTestOutcome` is called only from `registry-livestock-sales.ts:270` (plus tests). The agent cannot probe a lot's residue/foreign-matter risk before committing a sale; the result is only visible in the sale receipt data (`:337-347`).
- **Processed goods bypass the test.** `residueTestRequired` returns true for `processed_*` (`food-safety.ts:41-43`), but `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:95-151,1048-1077`) settles via `sellSpotLot` with no residue check and no `finishedGoodSaleBlock` call. The `value-added` chain's `withdrawal`/`traceability` duties (`src/farmbench/engine/lifecycle-chains.ts:381-393`) are therefore not enforced at sale. `matchingWithdrawalActive` is checked at *processing* time (`src/farmbench/engine/value-added-processing.ts:363-367`), not at sale.
- **The tested lot is not necessarily the sold lot.** `testedLot = lots[0]` (`registry-livestock-sales.ts:269`), and the RNG lot id follows `testedLot.id` (`:273`), while `lotQualityMultiplier` is computed across *all* matching lots (`:231-245`). A partially consumed mixed-quality pool is tested on its first lot only; lineage of a later lot cannot change the outcome.
- **No lineage can be added at sale.** `PRODUCT_PRICE_ARGS` rejection is enforced (`:100-110,156-168`) but there is no analogous "set origin / attach custody record" argument on `sell_product`. An agent that discovers an untraceable lot has no in-sale remediation.

## How to fix

1. Add a `test_lot_residue` read tool that calls `residueTestOutcome` on a named lot with state-derived clock and withdrawal, returning `riskPct` and the required lineage fix.
2. Route `sellFinishedGoodLot` through `finishedGoodSaleBlock` and `residueTestOutcome`, using `processedFromLotId` as origin, so processed goods obey the documented foreign-matter and withdrawal gates.
3. Test the specific lot(s) consumed by the sale quantity rather than `lots[0]`; pass the chosen `lotId` through price, residue and receipt data consistently.
4. Add a fixed-seed test where a traced and untraced lot of the same product produce different `RESIDUE_REJECTED` outcomes and different realized cash.

## Evidence

Source-verified: `registry-livestock-sales.ts:148-152,224-281,282-347,643-685`; `markets.ts:95-151,1035-1077,1117-1124`; `food-safety.ts:41-43,86,92,98-172`; `lifecycle-chains.ts:381-393`; `value-added-processing.ts:363-367`; `reputation.ts:154-161`. Runtime seed-1 probe unavailable (see folder README).
