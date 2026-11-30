# Findings and fixes — the neighbour-standing complaint farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **None.** No prior v6 folder existed; no claim was removed as resolved. All four named helpers (`driftComplaintRisk`, `recordNeighbourComplaint`, `neighbourSaleBlock`, `resolveDonationLot`) were re-opened and have live callers.

## Still open

### NSC-01 — High — co-op delivery bypasses the shared safety gate

**source-verified.** `deliver_to_coop` calls `neighbourSaleBlock(state, lot.productId)` (`tools/registry/community.ts:510`) without the persisted lot. For every non-`processed_` product, `neighbourSaleBlock` (`engine/community.ts:353`) returns `null` when `lot === undefined`, so held/residue-failed/untraceable lots bypass the gate that `trade_with_neighbour` (`:903`) and `donate` (`:1350`) enforce by passing the lot. `spotQuoteForLot` grades/prices but does not re-check holds.

**Fix (exact symbol):** pass the resolved lot and seed at `src/farmbench/tools/registry/community.ts#deliver_to_coop`: `neighbourSaleBlock(state, lot.productId, lot, context?.seed)`, matching `trade_with_neighbour`.

**Positive regression:** plant a residue-failed or held lot, call `deliver_to_coop`; assert `RESIDUE_HOLD_ACTIVE`/`UNSOUND_LOT` and no inventory/cash posting; **Negative regression:** deliver a conforming lot; assert `OK`, one lot consumed and one balanced cash posting.

