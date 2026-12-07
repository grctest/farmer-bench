# Stage 7 — Profit

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. No dispatcher run was authorized; profitability is **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Revenue (custom work, ancillary) and costs (machinery, fuel, upkeep, travel, cancellation, liability) exist | source-verified | stages 2-6 |
| Reachable | Caps bound annual ancillary income | source-verified | `ancillary-income.ts#phaseAncillaryCapCents:45`, `#cappedAncillaryIncomeCents:71` |
| Executed | Ledger posts revenue and liability | source-verified | `custom-job-market.ts:432-526` |
| Effective | Net = revenue − liability, floored at zero for the operator | source-verified | `custom-job-market.ts:424` |
| Observable/recoverable | Returned reconciliation fields | source-verified | `custom-job-market.ts:528-545` |
| Settled/durable | NAV via scoring | source-verified | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Repeatable/economical | Not established; caller can suppress liability | not re-probed | `custom-job-market.ts:365-368` |

## Trace

- **Tool/schema / registration:** as stages 3-6.
- **Handler / engine mutation:** `acceptCustomJob` settles.
- **Scheduler/Night caller:** bookings settle at Night.
- **Persisted state/invariants:** terminal invariants at commit.
- **Observation/alert:** cap and booking notices.
- **Ledger/NAV:** one posting per accepted offer.
- **Source symbol:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Verdict

Technical support for a service year: **present**. Economic viability: **not established**, and cannot be trusted from a run while F26-03 lets the operator declare clean completion.
