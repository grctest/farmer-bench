# Stage 1 - Orientation

Goal: field/zone truth, information freshness, sensor coverage, trial confidence and enabling tools without hidden-state leakage.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`, `get_value_of_information`, `get_observation` | committed-artifact |
| Reachable | pass | observe domain, phase `'*'` | source-verified (registry pattern) |
| Executed | pass | `informationNetworkSnapshot` publishes rumours, knowledge flags, sensors, subscriptions, scouting counts and trial progress | committed-artifact |
| Effective | pass | advice observations publish accuracy/bias bands but omit the hidden `truth` field | committed-artifact |
| Observable / recoverable | pass | advice expiry alerts name `get_advice` | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: `get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`, `get_value_of_information`, `get_observation`.
- Owner symbols: `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot`; `src/farmbench/engine/info-network.ts#adviceObservation`.

## Findings

None.
