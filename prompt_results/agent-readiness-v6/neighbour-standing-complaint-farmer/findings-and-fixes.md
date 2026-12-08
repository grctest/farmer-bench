# Findings and fixes

Ranked. Evidence classes: source-verified, committed-artifact, runtime-probed, historical.

## Prior finding NSC-01 - High - RESOLVED (not re-reported as open)

`deliver_to_coop` now resolves the persisted lot (`tools/registry/community.ts:503-509`) and passes it to `neighbourSaleBlock(state, lot.productId, lot, seed)` (`572-577`). Held/residue-failed lots no longer bypass the shared gate through that path. Confirmed at the current symbol owner.

Re-verified (enhancement pass): `tools/registry/community.ts:503-509,572-577`; `engine/community.ts#neighbourSaleBlock` `:388-462` (lot-level gate `:422-435`, graded gate `:436-446`, finished-good gate `:450-461`). The other two call sites also pass the lot (`community.ts:973`, `:1426`). Source-verified.

## NSC-02 - Low - source-verified

**File/symbol:** [[src/farmbench/engine/community.ts#resolveDonationLot]] (`307-326`) used at `tools/registry/community.ts:1379-1389`.

**Why:** Without an explicit `lotId`, the product fallback returns the first lot that passes the donation gate, ignoring the requested `quantity`. If that lot holds fewer units than requested, the handler returns `INSUFFICIENT_INVENTORY` even when another sound lot of the same product could cover the gift. The agent is told to retry with an explicit lot id only implicitly.

**Exact fix:** Pass the requested quantity into `resolveDonationLot` (or select in the handler) and prefer the first allowed lot whose `quantity >= requested`, falling back to the current behavior when none can cover it so the specific block is still reported.

**Positive regression:** Two lots of the same product (1 unit and 100 units); donating 50 resolves the 100-unit lot and succeeds. **Negative regression:** A held lot with enough quantity is still refused with its specific block, and a request larger than all lots still returns `INSUFFICIENT_INVENTORY`.

Re-verified (enhancement pass): `engine/community.ts:307-326` returns the first gate-passing lot regardless of quantity; `tools/registry/community.ts:1379-1389` rejects when that lot has fewer units than requested. Source-verified. Fix assessment: valid as written; note that `resolveDonationLot` has one caller, so changing its signature is safe.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| NSC-01 | Confirmed resolved (High closed) |
| NSC-02 | Confirmed (Low) |
| New | None substantiated |

Counts: confirmed 1 / corrected 0 / invalidated 0 / new 0 (plus the NSC-01 resolution re-confirmed). No new defect was found in the drift, complaint, sale-block, donation or recovery paths; runtime frequency and the multi-season recovery curve remain unprobed.
