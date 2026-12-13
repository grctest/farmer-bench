# Stages 3-4 - Sale probe and lien guard

Lens: is a pledged asset's sale blocked by the actual sales handler, not just a notice?

## Stage 3 - Sale probe (source trace)

**Outlets that consult the guard** (`lienSaleGuard`, `src/farmbench/engine/lender.ts:846-853`):

| Outlet | Location | Id passed |
|---|---|---|
| Spot grain / elevator | `engine/market-system.ts:1562` | lot id |
| Marketing contracts | `engine/marketing-contracts.ts:1168` | lot id |
| Perennial blocks | `engine/perennial-blocks.ts:1192`, `1367` | lot/asset id |
| Finished-good lot sale | `tools/registry/markets.ts:752` | lot id |
| Forage sale | `tools/registry/markets.ts:201` | lot id |
| `sell_product` (livestock products) | `tools/registry/markets.ts:992` | **product id** |
| Machinery sale | `tools/registry/machinery.ts:1506` | machine id |
| Machinery auction | `tools/registry/machinery-auction.ts:183`, `415` | machine id |
| Lease sale | `tools/registry/leases.ts:1077` | parcel/lease id |
| Diversification assets | `tools/registry/diversification.ts:88` | collateral id |
| Manure sale | `tools/registry/manure.ts:90` | lot id |

**Finding (CL-01).** At `markets.ts:992` the guard receives `product`, while the pledge marker
is keyed by lot id (`collateral_pledge:<lotId>`, written by `pledge_collateral` at
`finance-credit.ts:859`). The lots actually consumed are chosen later by
`sellLivestockProduct` after a residue check (`markets.ts:1010-1035`), and the residue
candidate set is filtered by `candidate.productId === product` (`:1043-1046`). A pledged
receipted product lot therefore cannot be detected by this guard, and the sale proceeds. The
finished-good branch of the same tool is guarded by lot id (`markets.ts:752`), which shows the
intended pattern.

## Stage 4 - Lien guard

**What the code does.** `lienSaleGuard(applications, collateralId)` -> `lienSaleDecision`
(`lender.ts:856-874`) -> `pledgedSaleAllowed(isCollateralPledged, hasLienRelease)`; a refusal
gets `enablingTool` `release_lien` when a payoff exists, else `pay_off_lien`.

**Is it a notice or a gate?** A gate: every call site returns a refusal code
(`SALE_REQUIRES_LIEN_RELEASE`) or a block instead of settling. The guard has live callers listed
above, including the finished-good and forage paths. The `sell_product` product-id call is the
one mismatch (CL-01).

**Stale status (CL-04).** `LIEN_LOCK_MODE = 'memo_only'` with `enforced: false`
(`engine/transaction-friction.ts:362-390`) claims the pledge writer, release verifier and Night
enforcement "do not exist yet"; all three exist today (`finance-credit.ts:778`, `:895`, `:995`;
`lending-night.ts:168`), so the published readout understates the mechanism.
