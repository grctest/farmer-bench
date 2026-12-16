# Findings and fixes - cross-enterprise output flow

**Verdict: READY-WITH-GAPS.** Mint/consume paths are keyed and real; one sale
outlet skips the graded-lot gate, and source-herd identity can be lost after
consumption.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - `sell_product` skips the graded-lot sale gate

- Evidence: `src/farmbench/tools/registry/markets.ts` sale path calls only
  `finishedGoodSaleGate` (markets.ts:229); that gate returns null for a
  non-`processed_` product (`src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`,
  value-added-processing.ts:625-630). The graded gate
  `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`
  (value-added-processing.ts:481-512) is called by market-channels.ts:854 and
  community.ts:415 but not markets.ts.
- Impact: a `*-GRADED` post-harvest lot past its dated shelf life (or under a
  herd withdrawal) can settle through `sell_product`, a silent success.
- Fix: call `gradedLotSettlementBlock(state, lot, state.clock)`
  (value-added-processing.ts:527-539) before `sellSpotLot` in markets.ts, and
  map its code to the existing refusal codes.

## Medium

### F2 - Finished-good withdrawal check widens to every herd after source consumption

- Evidence: `finishedGoodSaleGate` looks up `batch.sourceLotId` in inventory and
  derives `sourceHerdIds` from it (value-added-processing.ts:644-653); the source
  lot is consumed by processing (stage 2). `sourceWithdrawalUntilTick` treats an
  empty herd list as "any herd" (value-added-processing.ts:611-618).
- Impact: conservative false blocks (a clean product refused because an
  unrelated herd is under treatment); conversely a post-processing treatment on
  the true source herd is only caught through this broad fallback.
- Fix: persist `sourceHerdIds` on the batch at processing time and use it in both
  probes; keep the empty-list fallback only for legacy batches.

### F3 - `consumeInventoryQuantity` has no shortfall contract or unit check

- Evidence: callers pre-check quantities (markets.ts:1053, forage.ts:821/853,
  flower-enterprise.ts:731, diversified-enterprises.ts:1546);
  `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` removes at
  zero without returning a shortfall.
- Impact: a caller that forgets the pre-check settles a partial amount silently;
  a unit mismatch is only caught at the sale boundary.
- Fix: return `{inventory, consumed, shortfall}` and assert the lot unit.

## Low

### F4 - No end-to-end chain probe

- Evidence: guarantee spread across unit tests; reference year is NAV-only
  (`docs/reference/scripted-year-baseline.json`).
- Fix: add the fixed-seed process/sell/re-sell probe from stage 8.

### F5 - No negative-quantity invariant for inventory lots

- Evidence: hub checks non-negative physical quantities generically
  (`lat.md/invariants.md#Invariant hub`) but no explicit zero-quantity lot rule.
- Fix: assert positive quantity or an explicit zero flag.

## Verified working (not findings)

- Processing consumes the source and mints one keyed output
  (`processValueAddedBatch`, `processHarvestLot`).
- A graded/processed lot cannot be re-processed for a compounded premium.
- Energy/digestate settlements are once-keyed (`energy-settlement:`,
  `biogas-settlement:`, `power-export-settlement:`).
- `sell_product` refuses forged processed lots (`UNKNOWN_LOT`, markets.ts:206-228).
