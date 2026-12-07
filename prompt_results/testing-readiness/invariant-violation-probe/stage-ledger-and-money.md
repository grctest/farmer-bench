# Stage: ledger, money and units

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `postLedgerEntry` validation | yes | yes | every posting | yes | TypeError | per posting | yes |
| `assertLedgerBalanced` | yes | yes | writer + hub | partial | TypeError | per tick | yes |
| `assertSafeInteger` | yes | yes | money math | yes | RangeError | per value | yes |

## Trace

- Tool/schema: ledger writes come from engine helpers, not directly from a tool argument.
- Registration/availability: `postLedgerEntry` (`src/farmbench/engine/ledger.ts:147`) is the writer. It calls `validateEntries` (`ledger.ts:552-571`), which requires at least two entries, known accounts, no duplicate account in one posting, and positive safe-integer amounts. It then checks debit/credit balance and calls `assertLedgerBalanced(next)` (`ledger.ts:165-181`, `255`).
- Handler: `assertLedgerBalanced` (`ledger.ts:377-407`) checks global account debits === credits and per-posting debits === credits. It is invoked by the hub through `assertLedger` (`src/farmbench/engine/state/invariants.ts:160`, `1130`).
- Engine mutation: `postLedgerEntry` builds a new immutable ledger and never mutates the old one (`ledger.ts:250-256`).
- Scheduler/Night caller: finance systems post during ticks; the hub checks at the phase boundary.
- Persisted state/invariants: the hub re-checks a restored ledger. However `assertLedgerBalanced` alone does not re-run `validateEntries`, so a hand-corrupted persisted posting with unknown accounts or negative amounts that still sums to zero would pass (`INV-04`).
- Observation/alert: `TypeError` with the posting id or debit/credit totals.
- Ledger/NAV: `accountBalanceCents` derives account balances from the chart of accounts (`ledger.ts:360-374`); `profitAndLossCents` folds income/expense (`ledger.ts:410-419`).

## Money and units

`src/farmbench/core/money.ts` brands money, validates safe integers (signed money) and non-negative integers (quantities), checks overflow on addition, uses bigint exact half-even ratios and largest-remainder allocation (`money.ts:17-161`). `src/farmbench/core/units.ts` centralizes unit vocabularies and conversion factors (`units.ts:13-217`). No off-by-one or overflow defect was found in these helpers statically; `assertSafeInteger` normalizes `-0` to `0` (`money.ts:26`).

## Evidence class

Source-verified (file:line). Runtime not re-probed.
