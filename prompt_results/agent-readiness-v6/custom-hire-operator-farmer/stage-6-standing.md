# Stage 6 — Standing

Compare `get_reputation`/`get_community` before and after timely, late, failed and cancelled work; trace `adjustReputation`, neighbour standing, contractor price/terms and future quotes. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Reputation/community read tools and standing-mutating paths registered | source-verified | `community.ts:406,475`; `reputation.ts#adjustReputation:205` |
| Reachable | Standing changes on custom-work outcomes | source-verified | `custom-job-market.ts:425-427`; `finance.ts#applyCustomWorkStandingHit:200` |
| Executed | `customJobStanding` and `recordCustomWorkSale` mutate standing/ledger | source-verified | `custom-job-market.ts#customJobStanding`; `finance.ts#recordCustomWorkSale:246` |
| Effective | Reputation feeds price and terms multipliers | source-verified | `reputation.ts#reputationPriceMultiplier:109`, `#reputationTermsMultiplier:115` |
| Observable/recoverable | Standing delta observable via read tools after the action | source-verified (design) | `community.ts` |
| Settled/durable | Standing persists on the community seam | source-verified | `lat.md/state-seams.md` |
| Repeatable/economical | Higher standing should improve future terms | source-verified (multiplier exists) / not re-probed | `reputation.ts` |

## Trace

- **Tool/schema:** read + accept/cancel/hire.
- **Registration/availability:** reads `*`; mutations `M/A/E`.
- **Handler:** `customJobStanding`, `applyCustomWorkStandingHit`.
- **Engine mutation:** reputation/neighbour standing.
- **Scheduler/Night caller:** settlement adjustments.
- **Persisted state/invariants:** reputation records.
- **Observation/alert:** `get_reputation` next enabling tool.
- **Ledger/NAV:** standing hits can pair with a cash/liability posting.
- **Source symbol:** `src/farmbench/engine/reputation.ts#adjustReputation`, `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit`.

## Defects

- **F26-03 (High):** because `daysLate`/`completed` are caller-supplied, the standing hit is also caller-controlled (a caller can report a clean, on-time job every time). See findings.
- A cancelled contractor booking posts a penalty; whether the durable standing effect always accompanies it was not source-verified.

## Verdict

Partially functional: standing mechanisms exist and feed multipliers, but their inputs are caller-declared on the custom-job path.
