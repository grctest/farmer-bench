# Stage 4 — Nightly life and deadlines — collateral and lien

Verdict: **Functional**. Covenant check day, cure deadlines and pending-pledge settlement run in Night with non-destructive breach paths. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Covenant check day 306 | source-verified | `lender.ts` | present |
| Pending pledge settlement | source-verified | Night finance passes | present |
| Missed deadline produces notice | source-verified | breach markers/notices | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status`, Night composer |
| Exact schema | read-only status |
| Registration / availability | finance domain |
| Handler | covenant results from state |
| Engine mutation | breach/cure markers |
| Scheduler/Night caller | `lending-night.ts` |
| Persisted state / invariants | application prefixes |
| Observation / alert | `COVENANT_*` notices enabling `get_lender_status` |
| Ledger / NAV settlement | enforcement only |
| Exact source symbols | `COVENANT_CHECK_DAY`, `openCovenantBreaches` |
| Evidence class | source-verified |

## Findings raised here
None.
