# Stage 12 — Economics, profit, invariants and repeatability

**Stage verdict: Not verifiable beyond source.** Source-only reconciliation shows wage, milk-quality and gate mechanics with persisted state; no fixed-seed 365-day run was performed.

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

- **Engine mutation.** Payroll and quality deductions post ledger entries. _[source-verified]_

## Consequence

Technical support partial in source; milker profitability not established.
