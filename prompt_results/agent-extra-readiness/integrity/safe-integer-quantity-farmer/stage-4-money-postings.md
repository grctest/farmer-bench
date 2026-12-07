# Stage 4 — Money postings

Do all cash and price fields remain non-negative safe integers after each
posting?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Ledger entry amounts positive safe integers | Yes | `ledger.ts:552-570` |
| Account totals asserted | Yes | `ledger.ts:198-199` |
| Posting sequence bounded | Yes | `ledger.ts:233-239` |
| Market prices positive integers | Yes | `invariants.ts:1580-1584` |
| Cash may be negative | Yes, by design | `assertNonNegative` does not include cash |
| Every money field swept | No, fixed list | F-SI-02 |

## Per-stage trace

- **Tool/schema:** sales, purchases, loans, fees.
- **Registration/availability:** all finance tools.
- **Handler:** posts via `postLedgerEntry`.
- **Engine mutation:** ledger + finance.
- **Scheduler/Night caller:** Night settlement.
- **Persisted state/invariants:** hub `assertLedger` + `assertNonNegative`.
- **Observation/alert:** rejection on unsafe amount.
- **Ledger/NAV:** this stage.
- **Source symbol:** `src/farmbench/engine/ledger.ts#validateEntries`.
- **Evidence class:** source-verified.

## What works

A posting cannot carry a fractional, zero or negative amount, and account totals
cannot overflow the safe-integer range.

## What is broken or missing

Cash is intentionally signed; other money fields are only checked if they appear
in the hub's hand-maintained list (F-SI-02).

## How to fix

See F-SI-02.
