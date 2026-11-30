# Stage 8 — Failure modes and recovery — collateral and lien

Verdict: **Functional**. Ineligible collateral, duplicate pledge, missing payoff for release and blocked sales each return specific codes without posting cash. Evidence: source-verified.

## Evidence matrix

| Failure | Evidence class | Source symbol | Status |
|---|---|---|---|
| Unknown collateral | source-verified | `pledge_collateral` `UNKNOWN_COLLATERAL` | specific |
| Duplicate pledge | source-verified | `alreadyPledged` flag + idempotent recorder | safe |
| Release without payoff | source-verified | `recordLienRelease` payoff check | specific |
| Blocked sale | source-verified | `SALE_REQUIRES_LIEN_RELEASE` | specific |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `pledge_collateral`, `release_lien`, `pay_off_lien`, sale tools |
| Exact schema | canonical keys admitted; alias gap (LIEN-04) |
| Registration / availability | finance domain |
| Handler | state-derived validation |
| Engine mutation | no mutation on rejection |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | marker prefixes |
| Observation / alert | rejection codes/reasons |
| Ledger / NAV settlement | no post on rejection |
| Exact source symbols | `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard` |
| Evidence class | source-verified |

## Findings raised here
None beyond LIEN-04 (alias tools cannot express the keys their handler reads).
