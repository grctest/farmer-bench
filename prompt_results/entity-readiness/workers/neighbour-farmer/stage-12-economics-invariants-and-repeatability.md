# Stage 12 — Economics, invariants and repeatability

**Stage verdict: Not verifiable beyond source.** Source-only reconciliation shows trade/complaint/donation costs and standing persistence; no fixed-seed 365-day run performed.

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

- **Engine mutation.** Trade/donation/mitigation post ledger entries. _[source-verified]_

## Consequence

Relationship profitability not established.
