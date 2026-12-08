# Findings and fixes - 29

Severity counts: **Critical 0, High 0, Medium 1, Low 1.**

Enhanced counts: **Critical 0, High 0, Medium 2 (1 corrected + 1 new), Low 1.** Dispositions: 1 confirmed, 1 corrected, 0 invalidated, 1 new.

Summary: the anti-mint loop is live. No mint path, no dead settlement seam. Two reporting/UX drifts remain.

## S29-2 (Medium, corrected) - Reported spot price/friction can exceed what was actually paid

- **Evidence class:** source-verified.
- **Where:** `sellSpotToolEntries` [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]], call at lines 734-744; reported at 873-877 and 906-908. Cap applied in [[src/farmbench/engine/markets.ts#sellSpotLot]] lines 942-949.
- **Why it matters:** `sell_spot` passes an engine-derived `effectivePrice` but leaves `priceIsStateDerived` at its `false` default, so `sellSpotLot` still applies the 2x-authoritative-quote cap. If the certification premium (9%) plus advice multiplier (<=1%) plus a high standing destination push `effectivePrice` above 2x the elevator quote, settlement silently uses the lower quote while the tool still reports `effectivePriceCentsPerUnit` and computes friction/spread from the higher one. The agent's reconciliation (`effectivePrice * paidQuantity` vs `cashDelta`) then fails, which looks like a mint/loss bug even though cash is correct.
- **Exact fix:** have `sellSpotLot` return the `settlementPriceCents` it actually used and report that as `effectivePriceCentsPerUnit`, and compute `spotSaleFrictionCents` from that returned price rather than `effectivePrice`; alternatively pass `priceIsStateDerived: true` at the `sell_spot` call site (markets-tool-sell-spot.ts:734) since `effectivePrice` is engine-derived, and document that the cap is intentionally lifted. Prefer the first (report truth).
- **Positive regression:** with a high-standing buyer and an active certification, sale reports `effectivePriceCentsPerUnit * paidQuantity - friction == cashDelta`.
- **Negative regression:** a caller-supplied `priceCents` is still rejected with `CALLER_PRICING_IGNORED`, and a sale priced above 2x the quote for a `sample`-grade lot still settles at the quote.

**Correction (enhancement pass):** the money/reporting divergence is real, but the stated 2x-cap trigger is not reachable through `sell_spot`. The two standing multipliers each lie in roughly 0.938..1.063 ([[src/farmbench/engine/reputation.ts#reputationPriceMultiplier]] is `0.95 + score/1000`, times a regulator factor bounded to 1 +/- 0.0125), the certification premium is at most 9% ([[src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION]]), the advice cap is 1% ([[src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS]]), and the state-derived lot-value factor is capped at 1.2 in [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]; the product is about 1.5x, below 2x. The reachable trigger is the `sample`-grade branch at markets.ts:945-949: a sample-grade lot always settles at `spotQuoteForLot`'s `authoritativePriceCents`, while markets-tool-sell-spot.ts:876 and the friction basis at 752-757 still use the pre-cap `effectivePrice`. Any certification, advice or destination-standing premium on a sample-grade lot therefore produces a reported price the seller did not receive.

**Re-verified fix:** the preferred fix above stays valid and is the only one that covers the sample-grade branch; passing `priceIsStateDerived: true` would not help, because markets.ts:945-949 ignores that flag for sample grade.

## S29-1 - Price-rejection errors do not name an enabling tool (Low)

- **Evidence class:** source-verified.
- **Where:** [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]] lines 247-259 (`CALLER_PRICING_IGNORED`); [[src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS]] lines 438-447 (`product price is catalog-controlled`).
- **Why it matters:** an agent that tried a price is told it is ignored but not where the authoritative price comes from, so it must guess between `get_elevator_matrix`, `manage_markets` and observation.
- **Exact fix:** add `enablingTool: 'get_elevator_matrix'` (or `'manage_markets'` for the bid) to the spot rejection data, and `enablingTool: 'get_species_status'` or the livestock quote tool to the livestock rejection.
- **Positive regression:** the rejection payload contains `enablingTool` and that tool returns a positive quote for the lot.
- **Negative regression:** a rejected price still leaves state unchanged (no ledger, inventory or cash mutation).

Re-verified: markets-tool-sell-spot.ts:247-259 still returns `{ rejectionCode: 'CALLER_PRICING_IGNORED', ignoredArgs, field, reason }` with no `enablingTool`; [[src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS]] is still at registry-livestock-sales.ts:181-190, with the rejection at 435-447. (source-verified)

## Non-finding: suspected dead seam

The prompt suggested `sellSpotLot` may be a pure quote helper bypassed by a caller price. It is not: [[src/farmbench/engine/markets.ts#sellSpotLot]] posts the ledger and consumes inventory, and is called by `sellSpot`, `sell_spot`, `settle_elevator` and finished-good sale. Recorded as a stale premise, not a defect.

Re-verified: `sellSpotLot` (markets.ts:851-1048) is called from tools/registry/markets.ts:215/800, markets.ts:729, markets-tool-sell-spot.ts:734, logistics.ts:1868, market-channels.ts:1148, community.ts:715/1077, advanced-systems.ts:651, lease-engine.ts:1314, marketing-contracts.ts:1223 and market-system.ts:1660. (source-verified)

## New findings (enhancement pass)

## NEW-01 - Unknown lotId is priced without that lot, then a different lot is sold (Medium)

- **Evidence class:** source-verified.
- **Where:** [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]] markets-tool-sell-spot.ts:142-151 (a named lot that does not exist is never rejected), 290-305 (`preflightLot` is `undefined`), 400-412 (`lot` is `undefined`), 607-650 (`settledPricing` is built with no lot quality inputs), 722-744 (`sellSpot` re-picks the first matching lot and settles it).
- **Why it matters:** the caller controls which lot is priced (none) and which lot is sold (the first match). Moisture, DON, grade and other lot quality inputs that [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] would apply are skipped, so the effective price can be above the sold lot's authoritative quote (bounded only by the 2x cap in [[src/farmbench/engine/markets.ts#sellSpotLot]]). The reported lotId is not the lot that left inventory, and the reported price is not derived from it.
- **Exact fix:** reject a non-empty `lotId`/`lot_id` that resolves to no inventory lot with `UNKNOWN_LOT` (plus `enablingTool: 'get_inventory'` or `sell_spot`) before pricing; alternatively resolve `preflightLot` and `lot` from one variable and refuse when the caller named an id that does not resolve. Never fall through to `sellSpot` after an id was supplied.
- **Positive regression:** `sell_spot { crop: 'corn', lotId: 'does-not-exist', quantity: 10 }` returns `UNKNOWN_LOT` with unchanged cash and inventory.
- **Negative regression:** an omitted lotId still resolves the first matching lot and sells it as before; a valid lotId still settles that exact lot.
- **Cross-report:** the same root cause is reported as NEW-01 in the delivery-enforcement report (prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/findings-and-fixes.md), where it also skips the DELIVERY_REQUIRED gate. Fix once in the shared handler.

## Enhancement pass summary

- S29-2: **Corrected** - real reporting divergence, wrong trigger. The 2x cap is unreachable with bounded multipliers; the sample-grade branch (markets.ts:945-949) is the live trigger. Severity kept Medium.
- S29-1: **Confirmed** - no `enablingTool` on either price rejection (markets-tool-sell-spot.ts:247-259; registry-livestock-sales.ts:435-447).
- Non-finding (suspected dead seam): **Confirmed stale premise** - `sellSpotLot` is the live settlement with many callers.
- NEW-01: **New** - unknown `lotId` falls through to `sellSpot` and settles a different lot at a price derived without it.
- Counts: 1 confirmed / 1 corrected / 0 invalidated / 1 new.
