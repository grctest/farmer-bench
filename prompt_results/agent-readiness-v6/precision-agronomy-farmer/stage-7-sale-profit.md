# Stage 7 - Sale and profit

Goal: harvest and sell the crop; reconcile sensor, subscription, imagery, trial, scouting and intervention costs to yield, cash, receivables, inventory and NAV; repeat a cycle; do not claim information pays without evidence.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed / Reachable / Executed | pass | harvest and sale paths as in the crops-only audit | committed-artifact |
| Effective | **not established** | information costs are real cash debits, but no committed evidence shows a yield or profit delta from information spending | committed-artifact |
| Observable / recoverable | pass | `get_value_of_information` reports interval coverage across weather and price | committed-artifact |
| Settled / durable | not verified | ledger and NAV invariants exist; no replay run | not re-probed |
| Repeatable / economical | **not verifiable** | no fixed-seed precision-agronomy margin | - |

## Trace

- Tools: `harvest_field`, `sell_spot`, `sell_direct`, `sign_marketing_contract`, `get_value_of_information`.
- Owner symbols: `src/farmbench/engine/marketing-plan.ts#forecastIntervalCoverageAllVariables`, `#realizedMarketPriceCents`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Committed artifact: `docs/reference/scripted-year-baseline.json` (mixed, unprofitable).

## Findings

- **PA-04 (High)** information spending has no committed economic evidence; with PA-01/PA-02 the information edge is unproven. See `findings-and-fixes.md`.
