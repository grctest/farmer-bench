# Stage 2 - Posting

Trace `postLedgerEntry`; does it validate debits equal credits before mutating state?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `ledger.ts:147` |
| Reachable | Yes | source-verified | many engine callers |
| Executed | Yes | source-verified | each posting |
| Effective | Yes | source-verified | throws before returning new state |
| Observable/recoverable | Yes | source-verified | `TypeError` with totals |

## Stage trace

- Tool/schema: engine primitive used by all money-moving tools and night systems.
- Registration/availability: exported (`public/engine-finance.ts:133`).
- Handler: `postLedgerEntry(ledger, clock, memo, entries, onceKey?)`.
- Checks in order: once-key idempotency (`154-159`); **closed guard** (`160-164`); `validateEntries` (`165`, `552-570`) for >=2 entries, known unique accounts, positive safe-integer amounts; debit/credit totals equal (`166-181`).
- Engine mutation: builds new accounts/postings and calls `assertLedgerBalanced(next)` before returning (`250-256`).
- Scheduler/Night caller: finance-night settlement.
- Persisted state/invariants: ledger is part of `FarmState`.
- Ledger/NAV: yes.
- Source symbol: `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Evidence class: source-verified.

## Assessment

Fully functional for balance: an unbalanced posting cannot be returned, and the produced ledger is re-validated. The closed guard exists here but is defeated upstream by the `close_period` tool clearing the flag (FB12-H1).
