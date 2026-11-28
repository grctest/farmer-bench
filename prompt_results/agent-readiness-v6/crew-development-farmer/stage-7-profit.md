# Stage 7 — Profit

**Stage verdict:** Not verifiable. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Not verifiable | observe registry; schema: read-only | source-verified |
| Reachable | Not verifiable | * | source-verified |
| Executed | Not verifiable | no single profit tool; Night caller: Night labor/delegation passes + payroll settlement | source-verified |
| Effective | Not verifiable | Hiring/training/certification/wages/review withholding/incidents/work quality vs output | source-verified |
| Observable and recoverable | Not verifiable | Observation only; source symbols: observe registry | source-verified |
| Settled and durable | Not verifiable | postLedgerEntry + computeNav; state/invariants: Cash/receivables/NAV | source-verified |
| Repeatable and economical | Not verifiable | Hiring, training, certification, wages, withholding, incidents and work quality are modeled and settle through payroll/ledger, but no fixed-seed season was executed. Technical support and economic viability separated; runtime not re-probed. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | terminal NAV reads | source-verified |
| Exact schema (aliases / required / alternatives) | read-only | source-verified |
| Registration entry (exactly one) | observe registry | source-verified |
| Availability predicate | * | source-verified |
| Handler | no single profit tool | source-verified |
| Engine mutation | Hiring/training/certification/wages/review withholding/incidents/work quality vs output | source-verified |
| Scheduler / Night caller | Night labor/delegation passes + payroll settlement | source-verified |
| Persisted state and invariants | Cash/receivables/NAV | source-verified |
| Observation / alert | Observation only | source-verified |
| Ledger / NAV settlement | postLedgerEntry + computeNav | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Hiring, training, certification, wages, withholding, incidents and work quality are modeled and settle through payroll/ledger, but no fixed-seed season was executed. Technical support and economic viability separated; runtime not re-probed. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
