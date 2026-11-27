# Stage 13 — Failure modes, economics, invariants and repeatability

**Stage verdict: Not verifiable beyond source.** Named failures are real in source and guard paths fail safely; no fixed-seed 365-day run was performed.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | N/A | shared tools |
| Reachable | N/A | shared tools |
| Executed | NOT PROBED | no run |
| Effective | PARTIAL | costs real |
| Observable and recoverable | PASS | reads |
| Settled and durable | PARTIAL | NAV committed |
| Repeatable and economical | NOT PROBED | no second run |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `postLedgerEntry` | `engine/ledger.ts:141` | source-verified |
| `scoreFarmRun` | `engine/scoring.ts:968` | source-verified |
| `assertStateInvariants` | `engine/state/invariants.ts` | source-verified |

## Full trace

- **Engine mutation.** Wage/fuel/service/contractor/loss post ledger entries. _[source-verified]_

## Consequence

Machine-operator profitability not established.
