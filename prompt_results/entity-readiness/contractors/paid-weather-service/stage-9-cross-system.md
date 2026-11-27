# Stage 9 — Interaction with fields, herds, machines and staff

**Gate verdict:** Effective = fail for the paid service (no cross-system channel). **Stage: not functional** for advice-driven work; neutral where it should not reach biology.

## Question

Does advice touch only work-window decisions, sensors and cash — not field/herd biology directly — with no hidden machine-capacity dependency, no silent weather mutation, and work orders consuming the documented multiplier path?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Advice does not mutate weather | Holds — observation-only module, handler writes ledger/counters only | `info-network.ts:1-8`; `info-advice.ts:205-252` | source-verified |
| Advice does not touch field/herd biology directly | Holds | grep `adviceObservation` callers; `info-advice.ts:205-252` | source-verified |
| Work orders consume forecast via multiplier path | **Does not hold** — no consumer; work orders gate on seed flags, trafficability, frost actuals, labels | `registry-work-orders.ts:219`; `work-windows.ts:183-201`; `registry-work-order-harvest.ts:248` | source-verified |
| Hidden machine-capacity dependency | None in advice path; capacity applies only to real work orders | `scheduler/capacity.ts#capacityResourcesForState`; `info-advice.ts` (no capacity read) | source-verified |
| Sensor purchase changes forecast quality | Partially — `weatherSensorMultiplier` changes noise; no forecast object | `info-advice.ts:162-167`; `info-sensors.ts:203-209` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `get_advice`, `get_weather_forecast`, `manage_work_windows`, `buy_sensor` | `info-advice.ts:48`; `observe.ts:425`; `registry/work-windows.ts:22`; `info-economy.ts#buy_sensor` | source-verified |
| Registration / availability | All phase `*`/M-A-E; `get_advice`/`subscribe` have no prerequisites | respective registry entries | source-verified |
| Handler | Advice reads cash/field quality/market; sensor and subscription multipliers tighten noise | `info-advice.ts:142-204` | source-verified |
| Engine mutation | Ledger/counter; no field/herd/weather write | `info-advice.ts:205-252` | source-verified |
| Scheduler / Night caller | Scheduler calls `workWindowGate` and capacity but never advice | `registry/scheduler.ts:1249,1317`; `scheduler/index.ts#runScheduler` | source-verified |
| Persisted state / invariants | `infoNetwork.adviceVisits`, `sensors`, `subscriptionRecords`; invariants bound subscriptions and sensor arrays | `info-advice.ts:249`; `invariants-sensing-marketing-water.ts:556-573` | source-verified |
| Observation / alert | `get_weather_forecast` returns 7-day intervals; work-window alerts independent of advice | `observe.ts:465-501`; `work-windows.ts:221-256` | source-verified |
| Ledger / NAV settlement | Only the fee reaches cash/NAV | `info-advice.ts:208-224`; `scoring.ts:508` | source-verified |

## Findings

- **PWS-03 (Critical)**: the documented multiplier path terminates in a response field; no work-order consumer exists.
- **PWS-04 (High)**: free `get_weather_forecast` (`observe.ts:422-503`) and `manage_work_windows` supply the real weather decision surface without fee or subscription.
- No finding for biology contamination or silent weather mutation — those negative expectations hold.

Runtime: **not re-probed**. Caller search over `src/` is sufficient for the negative claim.
