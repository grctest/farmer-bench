# Stage 1 — Orientation

Tools: `get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`, `get_value_of_information`, `get_observation`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `fieldWorkToolEntries` (`tools/registry/field-work.ts:269`), `infoAdviceToolEntries` (`tools/registry/info-advice.ts:234`), `infoValueToolEntries` (`tools/registry/info-value.ts:46`) |
| Reachable | PASS | Read-only |
| Executed | PASS (source) | `adviceObservation` (`engine/info-network.ts:431`) |
| Effective | PASS | Information freshness/date carried through advice |
| Observable | PASS | `buildObservation` (`engine/observe.ts:2931`) |
| Settled/durable | PASS | Read-only |
| Repeatable/economical | N/A | Orientation |

## Trace
- Tool/schema: field/zone/climate/advice/value reads.
- Registration/availability: field-work, info-advice, info-value groups.
- Handler: advice/value handlers.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: info records.
- Observation/alert: `noticeEnablingTool` (`engine/observe-alerts.ts:3406`).
- Ledger/NAV: none.
- Evidence class: source-verified.
