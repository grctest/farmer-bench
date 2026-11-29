# Stage 6 — Reputation and standing — futures position

Verdict: **Partial**. Night enforcement prices standing into the margin floor, but the agent-visible readout does not, so a low-score position can appear safe before liquidation. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Reputation widens Night floor | source-verified | `market-system.ts:968-977` | present |
| Readout ignores standing | source-verified | `quotes.ts:645` | reproduces FUT-01 |
| `recordDefaultReputation` remembered | source-verified | `reputation.ts` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_futures_positions` |
| Exact schema | no caller score admitted |
| Registration / availability | markets domain |
| Handler | readout uses base rate only |
| Engine mutation | Night widens floor from state score |
| Scheduler/Night caller | Night market-system pass |
| Persisted state / invariants | reputation state |
| Observation / alert | maintenanceFloorCents readout |
| Ledger / NAV settlement | liquidation from true floor |
| Exact source symbols | `futuresMaintenanceFloorCents`, `standingPriceFactor` analogue |
| Evidence class | source-verified |

## Findings raised here
FUT-01 (recurs): at score 0 the real floor is 1.1x the published base; readout must use `futuresMaintenanceFloorCents`.
