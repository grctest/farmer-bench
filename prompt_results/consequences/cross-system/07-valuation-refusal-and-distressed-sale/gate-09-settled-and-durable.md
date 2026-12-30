# Gate 9 — Settled and durable

**Verdict: Partially functional.** Elevator tickets, machine auctions, disposal and custom
job-market settlements are durable and once-keyed; the ledger is double-entry with
invariant checks and snapshot verification. Two holes remain: same-day custom-work replay
double-posts (F4) and livestock auction/processor delivery have no replay key (F6).

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `settle_elevator`, `settle_machine_auction`, `relist_machine_auction`, `record_ancillary_income`, `accept_custom_job` (market), `manage_livestock action:auction`, `send_to_processing`, `dispose_contaminated_eggs`, `manage_storage`, `close_period` |
| Registration / availability predicate | Registered; phase-specific (`close_period` tax window) |
| Handler | `logistics.ts` (elevator), `machinery-auction.ts`, `finance.ts` (ancillary income), `custom-job-market.ts`, `livestock/registry-livestock-depth.ts` |
| Engine mutation | `elevatorSettlementTicketId` + `persistElevatorSettlement`; `machineAuctions[].status` (`sold`/`not_sold`); `customWorkCompletionKey` / `isCustomWorkSettled` / `recordCustomWorkSale`; `postLedgerEntry` with once-key; `processorSlotLedgerKey` capacity |
| Scheduler / Night caller | `settleDueProcessing`; `settleDueForwardContracts`; `closePeriod` on filing; `applyDeliveryWindowMisses` (once per missed booking because the booking is removed) |
| Persisted state | `elevator.settlements[]` (ticketId, lotId, year/day, netCents, lines, appliedGrade), `machineAuctions[]`, `programsState.funds[custom_work_settled:*]`, `ledger.postings` onceKeys, `scheduled[]` |
| Observation / alert | Receipt/ticket data returned by tool, `get_nav_breakdown`, `stateHash`; `assertElevatorSettlements` checks duplicate ids |
| Recovery action | N/A for ledger; duplicate ticket returns `ALREADY_SETTLED` (correct); custom work later-day `ALREADY_SETTLED` |
| Buyer / disposal gate | Same gates; no bypass of settlement |
| Ledger / NAV settlement | `assertLedgerBalanced` (debits = credits); `writeSnapshotImpl` deduplicates same tick/hash; `readLedgerRows` verifies row hashes; `computeNav` reads persisted ledger/cash; `close_period` whole-year once |
| Exact source symbol(s) | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`, `#settlementCashReconciliation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`, `#recordCustomWorkSale`; `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`; `src/farmbench/engine/state/invariants.ts#assertElevatorSettlements`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#readLedgerRows`; `src/farmbench/engine/facade.ts#stateHash` |
| Evidence class | `source-verified` |

## Verified once-only paths

- **Elevator:** deterministic ticket id from lotId + yearIndex + day + work-order suffix;
  partial settlement adds quantity + per-day index; a replay with the same lot or echoed
  `ticketId` returns `ALREADY_SETTLED` before any lot lookup or ledger post; contract
  `assertElevatorSettlements` rejects duplicate ticket ids at state invariants.
- **Machine auction:** a second settlement sees `sold` -> `AUCTION_CLOSED` or `not_sold`
  -> `NEEDS_RELIST`; `relist_machine_auction` does not re-charge the failed fee (7,500¢
  posted once).
- **Disposal/fines:** `refused-lot-disposal:<lotId>`, `contaminated-egg-disposal:<lotId>`,
  `settlement:livestock-evasion-fine:<movementId>` all use `postOnceKeyedLedgerEntry`.
- **Custom job market:** `recordCustomWorkSale` returns state early when
  `isCustomWorkSettled(state, evidenceId)` is true and persists the completion marker.
- **Snapshot/replay:** `writeSnapshotImpl` reuses an existing snapshot for the same
  tick+hash; `readLedgerRows` validates per-row digests; `assertLedgerBalanced` runs on
  invariants.

## Holes (findings)

- **F4:** `record_ancillary_income` allows a same-day repeat of the same completion
  evidence to post a second income/cash entry under no once-key; the evidence marker is
  day-scoped (`settlementMarker = absoluteRunDay + 1`). Only later-day replays return
  `ALREADY_SETTLED`.
- **F6:** livestock `auction` and `send_to_processing` do not bind a persisted id to the
  removal; a repeated identical call removes another head tranche (real head, not double
  credit, but no replay guard for the auction result).
- `sell_specialty_contract` uses contract `settledLotIds` (`ALREADY_SETTLED`) — the
  duplicate-contract guard is fine; only the standing gate is missing (F2).

Outcome: **Partially functional**.
