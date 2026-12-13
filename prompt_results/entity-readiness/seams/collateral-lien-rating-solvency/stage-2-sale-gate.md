# Stage 2 - Sale gate

`lienSaleGuard` returns the release requirement at most asset outlets, but two
lot-disposal outlets never call it.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Guard | `lienSaleGuard(applications, collateralId)` | source-verified `src/farmbench/engine/lender.ts:846-873` |
| Result | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool` `pay_off_lien` or `release_lien` | source-verified `lender.ts:858-873`, `:952-964` |
| Lot badge | `lienSaleStatusForLot` | source-verified `lender.ts:875-950` |
| Guarded outlets | spot, elevator, direct, specialty, Night limit fill, contracts, structures, machinery, leases, manure, perennial fruit, power export | source-verified `markets-tool-sell-spot.ts:233`, `logistics.ts:1733`, `market-channels.ts:714`, `markets-specialty.ts:954`, `market-system.ts:1562`, `marketing-contracts.ts:1167-1175`, `structures.ts:215`, `machinery.ts:1506`, `leases.ts:1077`, `manure.ts:90`, `perennial-blocks.ts:1192`, `diversification.ts:82-96` |
| Unguarded outlet | `deliver_to_coop` (cash sale through `sellSpotLot`) | source-verified `src/farmbench/tools/registry/community.ts:505-800` (`sellSpotLot` at `:726-741`; no `lien` search hit in the file) |
| Unguarded outlet | `donate` (lot transfer) | source-verified `community.ts:1380-1520` (inventory decremented at `:1475-1489`; no lien guard) |
| Other community gates | hold/traceability/residue via `sharedOutletLotBlock`, graded lot gate | source-verified `community.ts:422-446`, `:1461-1471` |
| Recovery | `pay_off_lien` then `release_lien` | source-verified `finance-credit.ts:891-984`, `:991-1120` |

## Trace

Pledged ids are recorded as `collateral_pledge:<id>` (`lender.ts:655-679`).
Each guarded outlet calls `lienSaleGuard` before consuming the asset and
returns the block with `pay_off_lien`/`release_lien`. `deliver_to_coop` and
`donate` consume inventory (coop delivery pays cash through `sellSpotLot`;
donation decrements the lot) with no lien check at all, so a pledged lot leaves
the farm and the pledge marker stays behind pointing at a lot that no longer
exists.

## Gates

- Exposed: **pass** - guard is exported and used.
- Reachable: **pass** - a pledged lot is reachable (warehouse receipt +
  `pledge_collateral`).
- Executed: **fail** - not every asset-disposal outlet calls the guard.
- Effective: **partial** - guarded outlets block correctly; the unguarded ones
  bypass.
- Observable: **pass** - the block names the release tool at guarded outlets.
- Durable: **pass** - the release marker persists.
