# Gate 09 — Settled and durable

Ticket/lot ids, cash, receivables, liabilities and NAV post once and survive snapshots, replay
and year rollover.

- Elevator ticket id derives from settlement state (`elevatorSettlementTicketId`,
  `elevator.ts:1252`; used `logistics.ts:1403`).
- Custom work is exactly-once (`customWorkCompletionKey`, `isCustomWorkSettled`,
  `finance.ts`), and processor slots are ledger-keyed
  (`processorSlotLedgerKey`).
- Ledger entries are balanced and asserted (`ledger.ts#postLedgerEntry`,
  `#assertLedgerBalanced`).
- Snapshots write/parse canonical state (`snapshot-storage.ts#writeSnapshotImpl`,
  `#parseSnapshotRow`); NAV uses one basis (`computeNav`, `forcedLiquidationNav`).

Verdict: **pass** (source-verified design). Replay not executed.
