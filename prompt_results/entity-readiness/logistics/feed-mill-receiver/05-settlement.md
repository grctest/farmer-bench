# Stage 5: Settlement

**Stage verdict: Fully functional** — every source-verifiable gate passes for a feed-mill hauled lot. Evidence class: **source-verified**. No runtime probe was performed.

Entity-specific question: does delivery consume capacity once, post freight and proceeds once, and does NAV count the lot once?

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | PASS | `settle_elevator` (order 54, phase `M/A/E`), `haul_load` (order 18) and `schedule_delivery` (order 53) are registered tools (source-verified). |
| Reachable | PASS | A bushel lot booked with `schedule_delivery dest=feed_mill`, hauled by `haul_load` and settled by `settle_elevator dest=feed_mill` is admitted by the handlers; the lot's `buyerId` carries the dest through Night (source-verified). |
| Executed | PASS | `haul_load` consumes the same-day booking exactly once and posts freight once; `applyHaulWorkOrder` mints one received lot with a deterministic receipt id; `settle_elevator` posts proceeds once under a state-derived replay key (source-verified). |
| Effective | PASS | Cash is posted by `sellSpotLot` at the state-derived `settledLotPriceCents` price; caller price/basis/premium are ignored and echoed in `ignoredArgs`; the ticket is reconciled to posted cash and fails closed on variance (source-verified). |
| Observable and recoverable | PASS | `settle_elevator` returns `ticketId`, `settlementTicket`, `ticketLines`, `settlementCents`, `revenueCents`, `queuedBu`, `ignoredArgs`; a replay returns `ALREADY_SETTLED` with the receipt id (source-verified). |
| Settled and durable | PASS | `persistElevatorSettlement` stores one record per ticket id in `state.elevator.settlements`; `elevatorSettlementTicketId` binds lot, year, day and work order, so retries and echoed ids cannot double-post. Ledger entries are monotonic `POST-` rows that survive the tick and year rollover (source-verified). |
| Repeatable and economical | NOT VERIFIED (no probe) | Source proves one-shot posting and NAV identity; no fixed-seed second-truck season was re-probed. |

## Complete trace

| Field | Value |
|---|---|
| Public tool | `schedule_delivery` → `haul_load` → `settle_elevator` (also `sell_spot` with `scheduleHaul: true` as the booking preflight) |
| Handler | `logisticsToolEntries` → `schedule_delivery.invoke`, `haul_load.invoke`, `settle_elevator.invoke`; `markets-tool-sell-spot` preflight calls `scheduleHaulBooking` |
| Mutation | `state.scheduled` booking consumed once by `haul_load`; one received lot minted by `applyHaulWorkOrder`; lot removed and cash/ledger posted by `sellSpotLot`; `state.elevator.settlements` appended once |
| Night caller | `crop-completion.ts#applyHaulWorkOrder` (via `completeCropWorkOrder`) — posts the handling fee, moves bushels/value to a received lot with `storageStructureId: 'elevator'` and `buyerId: dest`, and removes the fulfilled booking |
| Observation | `settlementTicket`/`ticketLines`, `settlementCents`, `revenueCents`, `queueWaitHours`, `queuedBu`, `buyerId`, `buyerReputationScore`, `ignoredArgs`, `ALREADY_SETTLED` on replay |
| Ledger effect | Freight: `marketing` debit / `cash` credit once in `haul_load` (lines 1230–1246). Handling fee: `storage` debit / `cash` credit in `applyHaulWorkOrder` (crop-haul.ts lines 555–564). Proceeds: `sellSpotLot` posts `crop_sales`/`cash`; queue idle and grade dockage post once with balanced contra legs (lines 1945–1985). Reputation applied once per ticket by `applyReputationTermsToSettlement` |
| Exact source symbols | `src/farmbench/tools/registry/logistics.ts#settle_elevator.invoke` (lines 1409–2165), `#scheduleHaulBooking` (advisory, line 593), `#persistElevatorSettlement` call (line 2027), reconciliation (lines 2007–2025); `src/farmbench/engine/elevator.ts#buildSettlementTicket` (line 922), `#elevatorSettlementTicketId` (line 1215), `#persistElevatorSettlement` (line 1237), `#settlementCashReconciliation` (line 1197), `#applyReputationTermsToSettlement` (line 1307), `#destinationRealizedPriceCents` (line 1270); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 476), `#gradeDiscountFromPriceCents` (line 384); `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (line 463); `src/farmbench/engine/scoring.ts#computeNav` (line 1032), `#collectRawSums` (line 766) |
| Evidence class | source-verified |

## Entity-specific checks

- Capacity consumed once at the canonical key: `schedule_delivery` writes `productId: dest` (canonical), `haul_load` reduces that scheduled quantity once (lines 1148–1168), and `applyHaulWorkOrder` removes the fulfilled booking by `dest` (crop-haul.ts lines 670–695) — **PASS** (source-verified).
- Freight posts once: `haul_load` calls `postLedgerEntry` exactly once on the success path, after work-order creation and only when activation succeeds (rejected activation returns before the post, lines 1198–1228) — **PASS** (source-verified).
- Proceeds post once: `settle_elevator` checks `state.elevator.settlements` for the derived `ticketId` or an echoed `suppliedTicketId` before any lot lookup or ledger write, returning `ALREADY_SETTLED` on a hit (lines 1449–1465), and `persistElevatorSettlement` refuses a duplicate id (elevator.ts lines 1241–1244) — **PASS** (source-verified).
- Ticket authority: `buildSettlementTicket` prints each line and sums exactly to net; `settlementCashReconciliation` requires the ticket net to equal posted cash or the handler returns the unchanged state with `SETTLEMENT_RECONCILIATION_FAILED` (lines 2003–2026) — **PASS** (source-verified).
- NAV counts the lot once: `applyHaulWorkOrder` reduces the source lot's quantity and value by `takeRatio` and adds one received lot carrying `takeValue`; `computeNav`'s `collectRawSums` sums `lot.valueCents` once over `state.inventory`; after sale the received lot is removed and cash rises — **PASS** (source-verified).
- Grade and price are state-derived: `settledLotPriceCents` is the pricing authority and `gradeDiscountFromPriceCents` is the live rate-based haircut; caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu`/`inspect` are echoed in `ignoredArgs` (lines 2108–2113) — **PASS** (source-verified).
- Cross-year durability: the ticket id includes `yearIndex`/`day`/`workOrderId`; persisted settlement records and ledger postings are part of hashed farm state, so a year boundary does not reset the replay guard — **PASS** (source-verified).
- Economic caveat: a feed-mill haul receives no channel premium/basis because it has no ranked offer (`destinationRealizedPriceCents` falls back to zero premium). This is tracked under `FM-NO-MATRIX-ROW`, not a separate settlement defect.

## Findings

- No stage-specific finding beyond the pack-wide items in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
