# Gate 8 — Valued and refused correctly

**Verdict: Functional (source-verified).** Grain outlets and equipment sale/collateral
read the same persisted quality, contamination, safety and condition truth; caller price
or grade labels are ignored.

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`, `haul_load`, `sell_product`, `sell_machine`, `list_machine_auction`, `alienate`/`sell_structure`, `record_collateral_pledge` (finance-credit), `pay_off_lien`/`release_lien`. |
| Handler | `marketsToolEntries`, `marketChannelsToolEntries`, `logisticsToolEntries`, `machinery.ts#sell_machine`, `auctionToolEntries`. |
| Engine mutation | `harvestToInventory` bakes loss/dockage into lot quantity/value; `settledLotPriceCents` and `effectiveGradeForLot` re-derive grade from persisted moisture, DON, germination, bruise, refusal, co-storage risk; `machineSaleQuoteCents` reads condition + age/hours via `realisticResaleValueCents`; `auctionSettlement` nets 3% + 15,000c. |
| Scheduler / Night caller | `createMarketSystem` (`settleLimitOrdersNight`, co-stored risk stamps); `applyCoStoredRiskIndexesNight`; `advancePostharvestNight`; `advanceStoragePestsNight`. |
| Persisted state | Lot `grade`, `moisturePct`, `valueCents`, `storageQuality`, `donRiskPct`, `germinationPct`, `bruisePct`, `refusalReason`, `coStoredMateRiskIndexes`; machine `condition`, `resaleValueCents`, `engineHours`, `leased`, `attachmentId`. |
| Observation / alert | `get_machinery_status.saleQuoteCents` equals the sale handler quote; `get_storage_status` publishes lot quality; `get_elevator_matrix` ranks buyers; `LOT_REFUSED`/`RESIDUE_HOLD_ACTIVE` notices. |
| Recovery action | Dry/aerate, re-grade (`process_harvest_lot`), `sell_spot` alternate buyer, `stone_pick` pre-harvest, `repair_machine` before resale, release lien, `appeal_contract_default`. |
| Buyer / disposal gate | `settledLotPriceCents` uses the single canonical `GRADE_DISCOUNTS` (`CANONICAL_GRADE_DISCOUNTS`); `lienSaleStatusForLot`/`lienSaleGuard` block pledged lots/machines; `buyerStandingBlock` refuses suspended buyers; `sell_machine` ignores caller prices (`IGNORED_SELL_MACHINE_PRICE_KEYS`) and blocks leased/in-use/contaminated/sprayer-residue assets. |
| Ledger / NAV settlement | Sale proceeds post `cash` / `equipment` / `other_income` or `equipment_disposal_loss` with `machineBookValueCents` capped at the equipment ledger balance; grain sales post `cash`/`crop_sales` with settlement ticket once-key (`elevatorSettlementTicketId`). |
| Exact source symbol(s) | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_DISCOUNTS`; `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`, `#machineBookValueCents`, `#realisticResaleValueCents`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/lender.ts#lienSaleStatusForLot`, `#lienSaleGuard`; `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`. |
| Evidence class | `source-verified`. |

## Anti-laundering checks

- Caller grade/price cannot clear persisted lot refusals: `settledLotPriceCents`
  resolves `donRisk`/`germination`/`bruise`/`severeMoisture` before the grade ladder, and
  `cropQualityRefusal` can force `sample` (or a refusal).
- `sell_machine` echoes `ignoredArgs` for caller price keys and quotes from
  `machineSaleQuoteCents`; the auction path (`auctionRealisedGrossCents`) caps/varies
  realisation but never lets the caller set a price.
- Pledged collateral is un-sellable until `pay_off_lien` and `release_lien`; the same gate
  applies to spot, elevator, direct, livestock-product and forced-sale paths
  (`lienSaleStatusForLot`).
