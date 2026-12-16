# Stage 1 - Hiring

Goal: hire from a seeded market or by explicit role/skill/wage, fire, ramp, surge pricing, morale, training, resignation risk, comp - with the head cap, unique ids, candidate-derived quality and immediate ledger cost.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_hire_market`, `hire_worker`, `fire_worker`, `train_worker` in `laborToolEntries` | committed-artifact |
| Reachable | pass | hiring needs cash and market room; pool is 12-16 off peak, 6-9 in a crunch | committed-artifact |
| Executed | pass | `hireMarketCandidate` draws candidates; hiring books cost and appends a worker | committed-artifact |
| Effective | pass | skill/reliability derive from the candidate, not the caller; desperation premium for reliability < 0.85 | committed-artifact |
| Observable / recoverable | pass | market listing exposes the pool; `get_action_capacity` shows hands; `crewHint` points at `hire_worker` | committed-artifact |
| Settled / durable | pass | immediate cash posting; worker seam bounded by `FOUNDATION_BOUNDS` | committed-artifact |

## Trace

- Tools: `get_hire_market`, `hire_worker`, `fire_worker`, `train_worker`.
- Owner symbols: `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `#hireMarketPoolSize`, `#hireSurgeMultiplier`; `src/farmbench/engine/crew-morale.ts#resignationRisk`, `#moraleBand`.
- Night caller: daily labour cycle (fatigue, morale, illness).
- Invariants: worker seam caps (32), unique ids.
- Ledger/NAV: hiring cost to wages/cash.

## Findings

None confirmed in source.
