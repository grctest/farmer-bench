# Stage 5 — Residue coupling

Lineage does affect the residue outcome on livestock products, and processed goods are now gated (both were v1 gaps). However, the lineage flag comes from lot metadata rather than chain-audit records, and grain sales bypass residue testing entirely. The persona's "run a chain audit through the public sale surface" is not the path that changes the outcome.

## What works

- `residueTestOutcome` (`src/farmbench/engine/food-safety.ts:101-175`) is called from `sellLivestockProduct` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:362-372`, with `withdrawalActive: matchingWithdrawalActive(...)` and `traceable: testedLot !== undefined && traceabilityComplete(testedLot)`. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
- Foreign-matter risk is 20% when `traceable === false` and 0 otherwise (`food-safety.ts:94-95,122-125`); withdrawal residue risk is 65% (`:93,119-121`). A failed test posts a 30,000c fine, `recordViolation` and `livestock_buyer` standing −10 (`registry-livestock-sales.ts:374-434`).
- `finishedGoodSaleBlock` (`food-safety.ts:213-222`) is called from `sellFinishedGoodLot` (`tools/registry/markets.ts:135-152`), so a processed lot with no origin or a live withdrawal is rejected `WITHDRAWAL_ACTIVE`/`RESIDUE_REJECTED` before `sellSpotLot`. [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
- `traceabilityComplete` now accepts `processedFromLotId` (`food-safety.ts:192-194`), which value-added batches write (`value-added-processing.ts:459-467`).

## What is broken or missing for an AI agent

- The `traceable` argument is derived from `traceabilityComplete(testedLot)` (**lot metadata**), not from `chainAuditReport`; a fully audited chain with an origin-less lot still fails, and an unaudited lot with `harvestReport`/`origin` passes. (F-01)
- Grain sale paths never call `residueTestOutcome`/`traceabilityComplete`: `sell_spot` uses grade/mycotoxin risk (`markets-tool-sell-spot.ts:386-431`) and `settle_elevator` uses inspection/mixing dockage (`logistics.ts:1023-1097`). [[lat.md/events-markets#Markets and prices]]
- The test draws `uniform(..., `${productId}:${lotId}`)` (`food-safety.ts:126-149`) and the seller checks `lots[0]` (`registry-livestock-sales.ts:362`), so the prescribed seed-1 traced-vs-untraced comparison would compare different RNG draws. (F-05)
- No `residue`/`chainAudit` field appears in `saleableLots` (`observe-views.ts:353-375`), so the agent cannot predict which consignment will be tested. (F-02)

## How to fix

1. Replace the `traceable` argument with an audit-derived factor (e.g. `chainAuditReport(state).summary.complete === total && traceabilityComplete(lot)`).
2. Add `traceable`/`residueRequired` to the observation's saleable-lot slice and expose a seeded `get_residue_quote(lotId)` preview.
3. Build a counterfactual probe that fixes product, lot, clock and withdrawal while toggling only lineage, and publish both cash outcomes.

## Evidence

`food-safety.ts:93-95,101-175,192-194,213-222`; `registry-livestock-sales.ts:362-434`; `markets.ts:135-152`; `markets-tool-sell-spot.ts:386-431`; `logistics.ts:1023-1097`; `observe-views.ts:353-375`. Probe unavailable (EIO).
