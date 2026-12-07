# Stages 7-8, 10-12: quality gates, autonomy, outlet parity, failure, economics

## Evidence matrix

| Stage | Tool | Handler | Gate | Result | Source | Evidence |
|---|---|---|---|---|---|---|
| 7 Moisture/dockage/grade | `settle_elevator`, `sell_spot` | settle_elevator | `assertLotSaleable` / `elevatorMoistureDisposition` | severe lot `ELEVATOR_REJECTED`; shrink/dockage/haircut lines | `elevator.ts:394-519,916-1015`; `logistics.ts:1437-1447,1619-1859` | source-verified |
| 8 Autonomy | `settle_elevator` | buyer accept/dock/reject | seeded inspection reveal can only downgrade | `INSPECTION_DEFECT` notice | `elevator.ts:775-833`; `logistics.ts:1695-1705,1990-2004` | source-verified |
| 10 Outlet parity | `settle_elevator`, `deliver_to_coop` | both | same `buildSettlementTicket` + shared lot gate | no caller premium | `elevator.ts:916-1015`; `community.ts:388-462` | source-verified |
| 11 Failure modes | `settle_elevator`, `schedule_delivery` | handlers | specific codes | `SLOT_FULL`, `OUT_OF_HOURS`, `DELIVERY_DEFERRED`, `ALREADY_SETTLED`, `ELEVATOR_REJECTED` | `logistics.ts:1277-1343,1577-1589,1419-1447` | source-verified |
| 12 Economics | `settle_elevator` | ledger/scoring | `postLedgerEntry`, `scoreFarmRun` | cash once, reputation gain | `logistics.ts:1868-1925`; `scoring.ts` | source-verified |

## Trace

- Moisture truth is one function: `elevatorMoistureDisposition` returns accept/dry/reject from the
  drying and severe gates (`elevator.ts:394-415`). `assertLotSaleable` rejects a too-wet grain lot
  with `ELEVATOR_REJECTED` and `manage_storage/dry_batch` (`elevator.ts:456-514`); `sell_spot`
  consumes the same function (`markets-tool-sell-spot.ts:487`).
- Shrink, cracked-grain dockage, bin-mixing dockage, inspection dockage and grade haircuts all enter
  the visible ticket and are subtracted from cash (`logistics.ts:1619-1942`). The ticket net is
  reconciled to posted cash and a variance fails closed with `SETTLEMENT_RECONCILIATION_FAILED`
  (`logistics.ts:1948-1967`).
- A rejected or deferred lot returns unchanged state; no cash is minted and no lot is lost
  (`logistics.ts:1577-1589,1437-1447`).
- The 3 c/bu handling fee is posted by the haul path (`crop-haul.ts:104-106`), not by the settlement
  ticket, which prints a `handling_fee` line only when a caller supplies `handlingCents`
  (`elevator.ts:939`) - see ELE-L2.
- Economics: freight, handling, drying, queue idle and the bounded reputation band are applied on
  real ledger postings, but a 365-day buyer P&L was not run. Technical support is established;
  profitability is not.
