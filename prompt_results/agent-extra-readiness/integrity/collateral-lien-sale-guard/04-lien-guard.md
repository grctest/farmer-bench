# Stage 4: Lien guard

**Agent goal:** trace `lienSaleGuard` from its definition to live sale handlers and confirm it gates settlement, not just a notice.

## The guard family

All in `src/farmbench/engine/lender.ts`:

| Symbol | Line | Role |
| --- | --- | --- |
| `lienSaleGuard(applications, collateralId)` | 844-849 | Public sale guard; delegates to `lienSaleDecision`. |
| `lienSaleDecision` | 856-871 | Reads `isCollateralPledged` and `hasLienRelease`, then names `pay_off_lien` or `release_lien` from `hasLienPayoff`. |
| `lienSaleStatusForLot(state, lotId)` | 893-914 | Lot-shaped answer with `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code`, `enablingTool`. |
| `fishLienSaleGuard(applications, lots)` | 924-934 | Derives fish collateral from the lots actually sold, ignoring a caller lot id. |
| `pledgedSaleAllowed(pledged, consent)` | 945-957 | Pure block decision; an unpledged lot is always allowed. |

Supporting markers: `isCollateralPledged` (629), `recordCollateralPledge` (637), `hasLienPayoff` (689), `recordLienPayoff` (697), `recordLienRelease` (794), `hasLienRelease` (819).

## Live caller chain (verified)

- **Guarded outlets:** `markets.ts` 208/764/1006, `markets-tool-sell-spot.ts` 233, `market-channels.ts` 715/766/818/1010, `logistics.ts` 1484, `markets-specialty.ts` 947, `marketing-contracts.ts` 1187, `market-system.ts` 1561, `structures.ts` 230, `machinery.ts` 1489, `machinery-auction.ts` 192/456, `leases.ts` 1059, `perennial-blocks.ts` 1182/1353, `diversification.ts` 88, `manure.ts` 90, `crop-animal-expansion.ts` 672.
- **Unguarded settlement paths:** `advanced-systems.ts` 780, `community.ts` 732/1102/1482, `value-added-processing.ts` 1050, `lease-engine.ts` 1333. See [03-sale-probe.md](03-sale-probe.md).

## What works

- **One decision, no re-derivation.** `lienSaleGuard` and `lienSaleStatusForLot` share `lienSaleDecision`, so the block code and next enabling tool cannot diverge between the two.
- **Fail-closed direction.** A pledged id without release is refused; an unpledged id is never blocked (`pledgedSaleAllowed`, 945-957). A caller cannot talk the guard out of a block: it takes only applications and an id.
- **Refusals happen before cash.** In each guarded outlet the lien check precedes the `sellSpotLot`/ledger call (for example `sell_spot`: guard at 218-248, sale at 769; `settle_elevator`: guard at 1484, sale at 1923).

## Gaps

- **The guard is a per-caller convention, not a settlement invariant (C1/H1/H2/H3).** `sellSpotLot` (markets.ts 932) has no lien check, so any new or overlooked caller silently bypasses the guard. The audit found six such paths.
- **Guard identity drifts from asset identity (C1, H3, M2).** The pledge is keyed to an id that can disappear or never be the id used at sale: hauling replaces the lot id, processing replaces the lot id, and machinery can be pledged by `equipmentId` while sales use `machineId`.
- **`sell_spot` can guard a different lot than it sells (M3).** The lien block (markets-tool-sell-spot.ts 218-248) resolves the lot without the `enforceDelivery` filter, while the sold lot is selected with it (405-417). A pledged elevator lot can be sold while the guard checked an unpledged farm lot.
- **`LIEN_LOCK_MODE` is a dead status label (L3).** `transaction-friction.ts` 362-376 publishes `memo_only` and `describeLienLock`, but no production code calls either (only a test references them). The documented "memo governs default-settlement liens" behaviour has no live consumer.
- **The "lot badge" does not exist (L4).** `lienSaleStatusForLot` is only called from `market-channels.ts` and `logistics.ts`; `get_inventory` does not annotate lots.

## Verdict

The guard is well-factored and genuinely gates the handlers that call it, but it is not enforced by the settlement layer, and id drift plus unguarded callers break the guarantee it is supposed to provide. Findings: C1, H1, H2, H3, M2, M3, L3, L4.
