# Stage 5 — Settlement

## Scope

`buildSettlementTicket` prices the persisted grade and moisture once, and NAV counts the lot once.

## Trace (evidence class: source-verified)

| Element | Detail |
|---|---|
| Public tool | `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1486`); `sell_spot` for the non-elevator spot path (`markets-tool-sell-spot.ts:123`); `get_storage_status` / `get_market` for the readouts |
| Handler | `settle_elevator` derives `effectiveGrade` from the lot (plus `binGradeAfterMixing` and inspection reveals), computes `wetLotSettlementAdjustment` for shrink and drying, prices with `settledLotPriceCents` (which re-applies the persisted quality dock), then calls `sellSpotLot` with the state-derived price. It then builds one `settlementTicket` (`logistics.ts:2128`) and reconciles `ticket.netCents` against the cash the ledger actually posted; a variance fails closed as `SETTLEMENT_RECONCILIATION_FAILED`. |
| Engine mutation | `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:884`) is the single ticket authority: quantity × price minus shrink, drying charge, grade discount and dockage; `elevatorSettlementTicketId` (`elevator.ts:1177`) replays one receipt per lot. `wetLotSettlementAdjustment` (`market-sale-paths.ts:495`) computes shrink/drying from the catalog profile and credits `dryingFeePaidCents` capped at the gross fee. `sellSpotLot` consumes the single lot (`consumeInventoryQuantity`, `storage-logistics.ts:1036`) and posts the balanced ledger entry. |
| Night caller | Night only ages the lot (`advanceStoredCropQuality`); settlement is an action-time mutation, not a Night writer |
| Observation | The tool returns the itemized `settlementTicket` (gross, shrink, drying, grade discount, dockage, net), `ticketId`, `ignoredArgs`, and a reconciliation check |
| Ledger effect | Cash/receivables debit, `crop_sales` credit, storage drying fee debit and any pre-paid drying credit net once; the sale removes the lot so it cannot be sold twice |
| NAV | `computeNav` (`src/farmbench/engine/scoring.ts:1141`) sums `lot.valueCents` once for the inventory bucket (`collectRawSums`, `scoring.ts:852-861`) and applies `refusedLotNavHaircutCents` for refused lots. A sold lot is removed from `state.inventory` by `sellSpotLot`, so it is not counted again. |
| Source symbols | `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `#elevatorSettlementTicketId`, `#binGradeAfterMixing`; `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment`; `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/scoring.ts#computeNav` |
| Evidence class | source-verified |

## Stage verdict

**Fully functional on the elevator path (source-verified); settlement credit is partial across outlets (F2).** The ticket prices the persisted grade/moisture once and reconciles to posted cash; NAV counts the lot once. Prepaid drying credit is only applied at the elevator/spot-with-elevator outlet, and it is not consumed after being credited (F2). Not runtime-probed.

**Post-implementation status:** F2 is closed and verified — settlement applies each prepaid drying credit once across outlets. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
