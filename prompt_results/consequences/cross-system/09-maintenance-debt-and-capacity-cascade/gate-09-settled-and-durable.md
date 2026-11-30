# Gate 09 — Settled and durable

Repair cash, accrued debt, liens, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Cash posting | repair cash posts to ledger once | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Balance assertion | ledger asserted balanced | src/farmbench/engine/ledger.ts#assertLedgerBalanced |
| Debt posting | upkeep debt debits repairs account | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Cap enforcement | accrual capped at 53 weeks per year | src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP |
| NAV posting | NAV reflects cash, debt, liens | src/farmbench/engine/scoring.ts#computeNav |
| Forced sale | liquidation NAV path exists | src/farmbench/engine/scoring.ts#forcedLiquidationNav |
| Snapshot durability | settlement survives snapshots | src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl |
| Hash stability | state hash covers settlement | src/farmbench/engine/facade.ts#stateHash |
| Cancel parity | duplicate cancels converge | src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder |
| Custom-work once | duplicate completion blocked | src/farmbench/engine/finance.ts#isCustomWorkSettled |

Verdict: Partial

Evidence class: source-verified with noted gap
