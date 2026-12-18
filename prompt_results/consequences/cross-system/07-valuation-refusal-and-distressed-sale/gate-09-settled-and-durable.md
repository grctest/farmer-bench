# Gate 9 - Settled and durable

**Verdict: PARTIAL** (F-07-02 collection once-key; F-07-05 elevator ticket id over-blocks)

**Evidence class: source-verified**

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days.

## Trace tuple

| Settlement | Id / once key | Duplicate handling | Ledger / NAV reconciliation |
|---|---|---|---|
| Elevator ticket | `SETTLE-<workOrderId>-<year>-<day>-<lotId>` (`src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`) | handler refuses a replay by derived id or echoed `ticketId` before lot lookup; `#persistElevatorSettlement` returns `replayed: true` | ticket net reconciled to posted cash by `src/farmbench/engine/elevator.ts#settlementCashReconciliation`; a variance returns `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state |
| Processor slot | `<processorId>:<year>-<day>` (`src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`) | slot ledger booked before `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; capacity refusal happens first | head/value write-down asserts conservation |
| Custom work | `custom_work_settled:<orderId>:<machineId>` (`src/farmbench/engine/finance.ts#customWorkCompletionKey`) | `#isCustomWorkSettled` plus ledger once key; the marker is persisted before the reputation posting | ancillary income capped by phase/season; liability to `losses` + `accounts_payable` |
| Evasion fine | `settlement:livestock-evasion-fine:<movementId>` (`src/farmbench/engine/livestock-sale-gate.ts#livestockEvasionFineOnceKey`) | `#postEvasionFine` consults the journal first and heals a dropped observation map | fine debits `fines`, cash then payable |
| Machine auction | listing id + `src/farmbench/engine/machinery.ts#auctionSettlement` | failed reserve marks `not_sold`, posts the flat failed-sale fee once; `relist_machine_auction` reopens without a second fee | net = gross - commission - transport, floored at zero |
| Lien release | `lien_release:<collateralId>` (`src/farmbench/engine/lender.ts#recordLienRelease`) | requires pledge + payoff; idempotent on repeat | removes the covenant-sale marker |
| Posting journal | `POST-######` monotonic sequence (`src/farmbench/engine/ledger.ts#postLedgerEntry`) | sequence from persisted high-water, `#hasLedgerOnceKey` / `#postOnceKeyedLedgerEntry` | `#assertLedgerBalanced`; a closed period rejects postings at or before its watermark |
| Collection | `NOTICE-COLLECTION-<item.id>`; **no ledger once key** | idempotency rests only on removing the scheduled row in the same committed state | cash/marketing posting in `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` (F-07-02) |
| Deferred payment | contract id + status transition | same structural pattern: `#settleDueForwardContracts` posts cash/receivables and zeroes `receivableCents` in one state write | buyer-default haircut applied when the marker is present |

## Gate checks

- **Distressed proceeds and refusal fees post once.** The elevator ticket, slot ledger, custom work, evasion fine and disposal keys all guard their postings; `postLedgerEntry` rejects a closed period and reuses a once key.
- **Durability.** Settlement rows and markers are canonical state, persisted by `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` and re-verified on read (`#parseSnapshotRow`, `#readLedgerRows`); replay restores the same frame. Year rollover does not clear any of them (gate 5).
- **NAV survives replay.** `src/farmbench/engine/scoring.ts#computeNav` and `#forcedLiquidationNav` are pure folds of state; `#reconcileNavBreakdown` proves the parts sum to the total; `src/farmbench/engine/facade.ts#stateHash` is canonical.
- **F-07-02.** `settleDueCollections` posts `cash`/`marketing` with `postLedgerEntry` and no `onceKey`. Normal snapshot replay restores the ledger and the scheduled row together, so no double-post is demonstrated; a restored-row/kept-ledger replay would double-post. Same pattern at deferred-payment settlement.
- **F-07-05.** The ticket id omits quantity and destination while `quantity = Math.min(lot.quantity, input.quantityBu)` permits a partial settlement. A legitimate second partial load of the same lot on the same day derives the same id and is refused `ALREADY_SETTLED`. This over-blocks rather than double-pays, so it is safe but economically wrong.
