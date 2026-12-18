# Gate 8 - Valued and refused correctly

**Verdict: Partially functional.** Grain outlets and equipment sale/collateral
consume the same persisted quality, contamination, safety and condition truth,
and no caller price upgrade was found at the outlets. But the zoned harvest path
creates lots that never carried the stone/header dockage the whole-field path
would have charged, so the same physical condition is valued differently by
harvest route before any outlet sees it.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`, `sell_machine`, `list_machine_auction`/`settle_machine_auction`, `pledge_collateral`, `release_lien`, `pay_off_lien`. |
| Registration/availability predicate | Phase `M/A/E`; stored grain collateral needs a warehouse receipt; leased machines cannot be sold; pledged collateral cannot be sold without a release. |
| Handler | `markets-tool-sell-spot.ts#sellSpotToolEntries`; `logistics.ts#logisticsToolEntries`; `machinery.ts#machineryToolEntries` (sell); `machinery-auction.ts#auctionToolEntries`; `finance-credit.ts#financeCreditToolEntries`. |
| Engine mutation | Inventory removal and cash post; machine removal and proceeds; pledge/lien markers in `programsState.applications`/`funds`. |
| Scheduler/Night caller | Night limit-order fills and delivery misses; market close; `lienSaleGuard` at every sale outlet. |
| Persisted state | Lot grade/refusal stamps, `elevator.tickets`, `programsState` pledge and release markers, `finance.cashCents`. |
| Observation/alert | Quote readouts (`get_elevator_matrix`, quality schedules), lien badges (`lienSaleStatusForLot`), `BUYER_SUSPENDED`. |
| Recovery action | Dry/clean/regrade; `record_warehouse_receipt`; `pay_off_lien` then `release_lien`; appeal contract default. |
| Buyer/disposal result | `settledLotPriceCents` returns price or a structured refusal (`NO_CONTRACT`, `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`); refused lots carry a disposal fallback. |
| Ledger/NAV settlement | Sale posts balanced cash/crop-sales (or receivables) entries; machinery sale posts cash/equipment/gain/loss; pledged asset NAV stays unchanged and only adds borrowing-base headroom at 60%. |
| Exact source symbol | `market-sale-paths.ts#settledLotPriceCents`, `#saleRefusalFor`, `#GRADE_DISCOUNTS`; `drying.ts#effectiveGradeForLot`; `storage-logistics.ts#storagePestBuyerGate`; `lender.ts#lienSaleGuard`, `#resolveCollateralValueCents`; `machinery.ts#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`; `buyer-standing.ts#buyerStandingBlock`. |
| Evidence class | source-verified; grading tables also committed-artifact in `lat.md/crop-operations.md` and `lat.md/marketing-channels.md`. No runtime probe. |

## Checks

| Check | Result |
|---|---|
| Caller grade/price cannot clear persisted refusal | `cropQualityRefusal` + `persistedRefusal` are evaluated before the ticket; caller price keys are echoed as ignored. |
| Cracked/wet/contaminated lot | `effectiveGradeForLot` caps at `sample` on refusal/mycotoxin, `settledLotPriceCents` re-caps on DON/bruise/severe moisture. |
| Co-stored heating mate | Bounded uplift, same at every outlet. |
| Equipment sale | Quote from persisted condition/hours/age; reserve can fail; commission and transport netted. |
| Collateral | Machine value from `resaleValueCents`; same condition truth as NAV; pledged machine cannot be sold before release. |
| Leased/liened/in-use asset | Leased refused; liened refused without release; in-use power unit refused. |
| Same-condition harvest route | **Inconsistent**: zoned settlement omits header-mismatch and stone dockage that whole-field settlement charges (F-04-11/F-04-12), so the zoned lot is worth more for the same field state. |
| In-use header | **Not refused** by sale/auction guards, which check only `boundMachineIds` (F-04-20). |
