# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year show cash and ledger reconciling at every
posting, or is the check advisory?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Check is advisory-only | No | throws `TypeError` (`invariants.ts:1132`) |
| Tool commit rejects on mismatch | Yes | `dispatcher.ts:1518-1535` |
| Persisted read rejects on mismatch | Yes | `snapshot-storage.ts:343-348` |
| Per-posting balance checked | Yes | `ledger.ts:177-181,255` |
| 365-day runtime probe | **Not performed** | no dispatcher probe authorized |

## Per-stage trace

- **Tool/schema:** full public surface.
- **Registration/availability:** standard ruleset.
- **Handler:** sales, loans, contracts, expenses.
- **Engine mutation:** postings.
- **Scheduler/Night caller:** Night settlement.
- **Persisted state/invariants:** snapshot round-trip.
- **Observation/alert:** rejections in the transcript.
- **Ledger/NAV:** terminal NAV.
- **Source symbol:** `ledger.ts`, `invariants.ts#assertLedger`.
- **Evidence class:** source-verified; **runtime not re-probed**.

## What works

Source evidence shows the check cannot be advisory: it throws and the dispatcher
converts the throw into a rejection.

## What is broken or missing

The fixed-seed 365-day runtime evidence was not produced in this environment.

## How to fix

Run the authorized dispatcher probe with seed 42 (or `--seed 1`) for 365 days,
post sales/loans/receivables, and assert after each posting that
`accountBalanceCents(ledger,'cash') === finance.cashCents`.
