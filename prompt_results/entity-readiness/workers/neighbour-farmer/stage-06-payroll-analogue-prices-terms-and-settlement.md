# Stage 6 — Payroll analogue: prices, terms and settlement

**Stage verdict: Partially functional.** Standing-adjusted prices post through `postLedgerEntry`; no caller override path found; exact banded price effects are provisional.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | trade tools |
| Reachable | PASS | standing gate |
| Executed | PASS | handler |
| Effective | PARTIAL | band partial |
| Observable and recoverable | PASS | reputation read |
| Settled and durable | PASS | ledger |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `communityTermsMultiplier` / `communityStandingMultiplier` real | `engine/community.ts:132-145` | source-verified |
| `postLedgerEntry` | `engine/ledger.ts:141` | source-verified |

## Full trace

- **Handler.** Price derived in handler. _[source-verified]_

## Consequence

No money mint; terms partially published.
