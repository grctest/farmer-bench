# Gate 9 — Settled and durable

Ticket/lot ids, cash, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover. Evidence class: **source-verified**; replay is not re-probed.

## Once-only authorities

| Settlement | Once mechanism | Evidence |
|---|---|---|
| Elevator ticket | `elevatorSettlementTicketId` = `SETTLE-<workOrderId>-<year>-<day>-<lotId>`, persisted in `elevator.settlements`; a retry naming the lot or echoing the receipt id returns `ALREADY_SETTLED` before the lot lookup | `elevator.ts:1221-1261`; `logistics.ts:1447-1473, 2008-2015` |
| Elevator ticket ↔ cash | `settlementCashReconciliation` compares the ticket net to the cash the ledger actually posted; a variance returns `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state | `elevator.ts:1203-1212`; `logistics.ts:1985-2007` |
| Ledger postings | `postLedgerEntry` rejects unbalanced entries and assigns monotonic `POST-` sequence ids that survive rollback/replay; `postOnceKeyedLedgerEntry` adds a journal-backed once key | `ledger.ts` |
| Machinery auction | listing status `sold` + machine removal; a replay gets `AUCTION_CLOSED` | `machinery-auction.ts:147-163, 310-325` |
| Custom work | `customWorkCompletionKey` / `isCustomWorkSettled` | `finance.ts` |
| Processor slot | `processorSlotLedgerKey` per processor/year/day, persisted beside legacy usage | `livestock-processing.ts:180-246`; `markets.ts:1928-1934` |
| Processor receivable | scheduled `processing` item carries `dueYearIndex`; `settleDueProcessing` compares absolute day and removes the item after posting | `market-system.ts:1141-1190`; `processorPickupFromSale` |
| Donation | `deriveDonationTransferId` = `donation-<year>-<day>-<neighbour>-<sourceId>` | `community.ts` |
| Refused/contaminated disposal | `postOnceKeyedLedgerEntry` keys `refused-lot-disposal:<lotId>` / `contaminated-egg-disposal:<lotId>`; the lot is removed | `food-safety.ts:701-762, 779-839` |
| Fines | `payOrAccrue` books the full fine: cash covers what it can, the rest goes to `accounts_payable` | `ledger.ts:365` |
| Uncovered obligations | `postUncoveredObligation` once per year | `finance/obligations-night.ts:302` |
| NAV | `computeNav` is a pure projection of the ledger plus asset marks; no independent counter to drift | `scoring.ts:1063` |

## Snapshot and replay durability

`writeSnapshotImpl` canonicalises once, deduplicates `(run_id, tick, state_hash)` and stores JSON plus SHA-256; `parseSnapshotRow` re-verifies the hash and runs `assertStateInvariants` on every read (`persistence/snapshot-storage.ts`). Ledger/event rows are content-addressed and per-row hashed (migration v10), so a replay that converges writes the same rows instead of duplicating them. The immutable `run_opening` table keeps the scoring baseline even when retention prunes recent snapshots.

## Year rollover

Scheduled processing receivables, obligations and contracts carry `dueYearIndex` and settle on the absolute day, so a pickup booked in December still pays in January (`market-system.ts:1141-1147`). Hold/standing/pledge stamps persist (gate 5).

## Caveat

On a **partial** elevator sale, `settle_elevator` passes `quantity: lot.quantity` (the whole lot) into `settledLotPriceCents` while only `quantity` bushels are sold (`logistics.ts:1604-1607, 1754-1755`). The delivery-miss penalty is divided by `max(1, quantity)` inside `applyCounterpartyTerms` (`market-sale-paths.ts:624-627`), so the per-unit penalty is diluted when the lot is larger than the sold quantity. Cash and inventory still settle exactly once; only the penalty allocation is off (F07-07, Low).

## Verdict

Gate 9 passes: every sampled settlement has a persisted once-key or a state transition that makes replay a no-op, and the ticket is reconciled against posted cash before it is persisted. The partial-sale penalty is the only allocation defect found.
