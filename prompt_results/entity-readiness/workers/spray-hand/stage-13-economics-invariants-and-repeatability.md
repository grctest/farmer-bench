# Stage 13 — Economics, invariants and repeatability

**Stage verdict: Not verifiable beyond source.** Source-only reconciliation shows hiring/exam/wage/chemical/drift costs and persisted consequences; no fixed-seed 365-day run was performed.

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

- **Engine mutation.** Exam/wage/complaint costs post ledger entries. _[source-verified]_

## Consequence

Spray-hand profitability not established by source-only audit.
