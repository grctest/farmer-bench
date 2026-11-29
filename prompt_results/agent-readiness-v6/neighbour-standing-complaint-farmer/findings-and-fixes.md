# Findings and fixes — Neighbour-standing complaint farmer

Re-derived from current source at commit `b170effb` (2026-11-28). No earlier v6 folder existed for this persona; there are no prior finding IDs to re-status. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| NSC-01 | High | 3 | `deliver_to_coop` calls `neighbourSaleBlock(state, lot.productId)` without the persisted lot. For every non-`processed_` product, `neighbourSaleBlock` returns `null` when `lot === undefined` (community.ts:353), so held, residue-failed, untraceable or unsound grain bypasses the shared safety gate that `trade_with_neighbour` (registry:822) and `donate` (registry:1269) enforce. `spotQuoteForLot` (markets.ts:721) grades and prices but does not re-check holds. | src/farmbench/tools/registry/community.ts:451; src/farmbench/engine/community.ts#neighbourSaleBlock:325/353; src/farmbench/engine/markets.ts#spotQuoteForLot:721 | source-verified | Pass the resolved lot and seed: `neighbourSaleBlock(state, lot.productId, lot, context?.seed)` at registry/community.ts:451, matching the `trade_with_neighbour` call; return the block code with its enabling tool before any quote/ledger write. | Plant a residue-failed or held grain lot, call `deliver_to_coop`; assert `RESIDUE_HOLD_ACTIVE` / `UNSOUND_LOT` and no inventory consumption or cash posting until remediated. | Deliver a conforming lot with the same call; assert `OK`, one lot consumed, one balanced cash posting, and no false block. |

## Re-statused claims

- No prior v6 deliverables existed for this persona; no claim could be removed as resolved. All four named core helpers (`driftComplaintRisk`, `recordNeighbourComplaint`, `neighbourSaleBlock`, `resolveDonationLot`) were re-opened in current source and have live callers.

## Now-fixed items

- None established in this run.
