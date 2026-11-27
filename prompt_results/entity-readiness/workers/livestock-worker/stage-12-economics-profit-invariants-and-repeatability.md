# Stage 12 — Economics, profit, invariants and repeatability

**Stage verdict: Not verifiable beyond source.** Source-only reconciliation shows real wage, care-cost and welfare mechanics; no fixed-seed 365-day run was performed.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | N/A | shared tools |
| Reachable | N/A | shared tools |
| Executed | NOT PROBED | no run authorised |
| Effective | PARTIAL | costs real |
| Observable and recoverable | PASS | reads |
| Settled and durable | PARTIAL | NAV committed |
| Repeatable and economical | NOT PROBED | no second run |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts:141` | source-verified |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts:968` | source-verified |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Engine mutation.** Hire/exam/payroll/comp claims post ledger entries. _[source-verified]_
- **Scheduler / Night.** `runNightDomainPasses` canonical order. _[source-verified]_

## Consequence

Technical support partial in source; livestock-worker economic viability not established.
