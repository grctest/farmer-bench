# Stage 6 — Balance computation

Check `accountBalanceCents` as the authoritative ledger sum used by the equality
check.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Single implementation | Yes | `ledger.ts:357-374` |
| Direction-aware (asset/expense vs liability/equity/income) | Yes | `371-373` |
| Unknown account rejected | Yes | `361-364` |
| Used by hub cash check | Yes | `invariants.ts:210,1131,1162` |
| Used by callers to mirror cash | Yes | many, e.g. `finance.ts:668` |
| Used by NAV | Yes | `scoring.ts:605,637` |

## Per-stage trace

- **Tool/schema:** N/A (pure function).
- **Registration/availability:** exported from `public/engine-finance.ts:132`.
- **Handler:** none.
- **Engine mutation:** none.
- **Scheduler/Night caller:** used by settlement callers.
- **Persisted state/invariants:** the hub's authority.
- **Observation/alert:** feeds readouts.
- **Ledger/NAV:** this is the ledger/NAV computation.
- **Source symbol:** `src/farmbench/engine/ledger.ts#accountBalanceCents`.
- **Evidence class:** source-verified.

## What works

One function computes the signed balance for every account, and both the writer
side (to set `finance.cashCents`) and the checker side (hub) use it, so there is
no second definition to drift.

## What is broken or missing

Nothing.

## How to fix

No fix required.
