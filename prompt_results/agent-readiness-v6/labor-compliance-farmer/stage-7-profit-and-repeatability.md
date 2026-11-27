# Stage 7: Profit and repeatability — labour-compliance farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially repeatable** (annual filing cycles work); economic viability **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Second annual cycle | `ALREADY_FILED` keyed by year `labour-compliance.ts:260-267`; `penalizedYears` per year `:375` | source-verified | pass |
| Penalty costs reach cash | `charge` fines/cash `labour-compliance.ts:347-352`; PPE cash `:470+` | source-verified | pass |
| NAV liabilities | `complianceLiabilityNavValueCents` `scoring.ts:603-605`; wages payable `scoring.ts:112,1178` | source-verified | pass |
| 365-day fixed-seed run | no probe | not re-probed | cannot claim |

## Complete trace
- **Persistence**: filings/obligations/PPE across ticks; year boundary re-opens filing duty; duplicate filing charge (F1) inflates costs.
