# Findings and fixes

Ranked. Evidence classes: source-verified, committed-artifact, runtime-probed, historical.

## Prior finding NSC-01 - High - RESOLVED (not re-reported as open)

`deliver_to_coop` now resolves the persisted lot (`tools/registry/community.ts:503-509`) and passes it to `neighbourSaleBlock(state, lot.productId, lot, seed)` (`572-577`). Held/residue-failed lots no longer bypass the shared gate through that path. Confirmed at the current symbol owner.

## NSC-02 - Low - source-verified

**File/symbol:** [[src/farmbench/engine/community.ts#resolveDonationLot]] (`307-326`) used at `tools/registry/community.ts:1379-1389`.

**Why:** Without an explicit `lotId`, the product fallback returns the first lot that passes the donation gate, ignoring the requested `quantity`. If that lot holds fewer units than requested, the handler returns `INSUFFICIENT_INVENTORY` even when another sound lot of the same product could cover the gift. The agent is told to retry with an explicit lot id only implicitly.

**Exact fix:** Pass the requested quantity into `resolveDonationLot` (or select in the handler) and prefer the first allowed lot whose `quantity >= requested`, falling back to the current behavior when none can cover it so the specific block is still reported.

**Positive regression:** Two lots of the same product (1 unit and 100 units); donating 50 resolves the 100-unit lot and succeeds. **Negative regression:** A held lot with enough quantity is still refused with its specific block, and a request larger than all lots still returns `INSUFFICIENT_INVENTORY`.
