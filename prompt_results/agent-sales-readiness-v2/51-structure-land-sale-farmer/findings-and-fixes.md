# Findings and fixes - structure/land sale

No Critical findings.

## LS-1 - Below-basis land sale posts no capital loss and strands basis
- **Severity:** High
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/leases.ts:1115-1152` (`sell_land`), with `bookBasisCents = Math.min(costBasisCents, salePriceCents)` (`:1121`) and gain-only posting (`:1142-1150`); helpers `parcel-transfers.ts:94-105`.
- **Why it matters:** when `salePrice < costBasis`, the handler credits `land` only `salePrice` and posts no loss. The remaining `costBasis - salePrice` stays on the land ledger although the parcel is gone from state. The balance sheet overstates land equity and the loss never reaches income. This is a ledger/state inconsistency on a legitimate sale path.
- **Exact fix:** credit `land` by the full `costBasisCents` and, when `salePrice < costBasis`, debit a capital-loss account by `costBasis - salePrice` (or credit land by `bookBasis` and debit loss by the shortfall) so debits equal credits and the land account is fully relieved.
- **Regression scenarios:** positive - sell a parcel below basis and assert the land ledger drops by the full basis and a loss entry is posted. Negative - sell above basis and assert the existing gain posting is unchanged.

## LS-2 - Structures NAV uses full-condition basis while sale realizes condition-scaled value
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/scoring.ts#structureNavBasisCents` (`scoring.ts:277-283`, returns `fullResaleValueCents`) and `#collectRawSums` (`:584-590`) vs `tools/registry/structures.ts:122-129,195-206` and `machinery.ts#auctionSettlement` (`:1973-1992`).
- **Why it matters:** a structure at 50% condition is carried in NAV at full-condition value but sells for 50% of it minus 3% commission and 15,000c transport. Even at 100% condition the sale books a loss equal to commission+transport because `bookValueCents` equals the pre-fee gross. NAV therefore overstates what an agent can realize, and every structure sale is a guaranteed loss against book.
- **Exact fix:** value the structures bucket at the same condition-scaled, sale-consistent basis used by `structureResaleValueAtCondition`, or price the sale from `fullResaleValueCents` and apply condition in one place; make `bookValueCents` the carrying basis net of expected frictions.
- **Regression scenarios:** positive - for each structure, NAV contribution equals the sale gross at current condition. Negative - a 50%-condition structure must not show NAV above its sale proceeds.

## LS-3 - (Premise) No dedicated structure sale tool
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `tools/registry/structures.ts:137` `sell_structure`; docs `tool-plumbing.md:109-121`.
- **Why it matters:** the prompt's premise is stale; there is a full engine-quoted sale path with in-use and lien gates.
- **Exact fix:** update the prompt/audit brief; no code change.
- **Regression scenarios:** positive - `sell_structure` appears in the registry. Negative - it is not duplicated in another group.

## LS-4 - (Premise) Land sale blocked under a growing crop
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `leases.ts:216-221,1039-1066`.
- **Why it matters:** the block is narrower than stated: only non-failed, non-perennial stands block, and the rejection is explicit with recovery tools.
- **Exact fix:** update the prompt; no code change.
- **Regression scenarios:** positive - a live annual stand returns `CROP_STAND_BLOCKS_SALE`. Negative - a perennial or failed stand does not block.

## LS-5 - Structure sale book value can drift from condition
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `structures.ts:201-206` uses `structure.resaleValueCents` for book value while gross uses `structureResaleValueAtCondition`.
- **Why it matters:** if `resaleValueCents` is ever stale relative to `condition`, the gain/loss is mispriced. Both currently derive from the same basis via `applyStructureConditionWrite` (`machinery.ts:521-533`), so this is a latent, not live, defect.
- **Exact fix:** derive book value from the same `structureResaleValueAtCondition` basis.
- **Regression scenarios:** positive - book value equals the gross for a structure. Negative - a deliberately stale `resaleValueCents` must not change the reported loss.
