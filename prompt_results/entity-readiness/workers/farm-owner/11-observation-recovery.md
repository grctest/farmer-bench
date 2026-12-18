# Stage 11 - Observation and recovery

Verdict: **Partial** (the observation is rich; the dedicated status tool is thin; some notices name no recovery tool).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| `buildObservation` discloses owner hours | source-verified | `observe.ts` 4650-4663: `ownerHoursForState` spread (budget, used, cap, overtime multiplier, overtime hours) | Holds. |
| It discloses owner workload | source-verified | `ownerStatusPayload` (wellbeing-system 389-451) -> score, band, slipRate, restDayRecommended, hoursWorked, fatigue/stress/sleepDebt | Holds. |
| It discloses span usage | source-verified | `observe.ts` 4655-4661: `directReports`, `spanUsed`, `spanLimit` from `ORG_OWNER_ID`/`OWNER_SPAN_OF_CONTROL` | Holds. |
| It discloses worker availability | source-verified | `readiness.crew` (role, skill, fatigue, certs), herd care readiness, work-window status | Holds. |
| It discloses the next useful action | source-verified | Alerts/deadlines carry `enablingTool` through `noticeEnablingTool`; `crewHint` for a no-crew farm (`machinery-labor` 41); `restDayRecommended` is a boolean with no enabling tool; illness/injury notices have no enabling tool | Partial. |
| Status tools disclose the same | source-verified | `get_owner_status` (`registry/observe.ts` 1699-1711) returns only `ownerStatusPayload` (no hours/cap/span); `get_action_capacity` returns owner hours but not span; `get_org_chart` returns span but not hours; `get_worker_exposure` returns `capacity.ownerHours` | Does not hold as one view (OWN-12). |
| Illness notices and assignment rejections identify a recoverable path | source-verified | Rejections: `OPERATOR_EXHAUSTED` with `enablingTool: rest_worker` (activation 337-348; assign_task 1174-1194); `delegate_work_order` maps `OPERATOR_EXHAUSTED` -> `rest_worker` (registry delegation 317-318). Notices: `WORKER_ILLNESS` has no enabling tool (labor-system 867-875); `WORKER_INJURY` none (841-848). | Partial. |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `get_owner_status`, `get_action_capacity`, `get_org_chart`, `get_worker_exposure`, `get_labour_compliance_status` | Read-only | Exposed |
| Availability predicate | n/a (reads) | | |
| Handler | `ownerStatusPayload`, `ownerHoursForState`, `orgChart` | Pure projections | Executed |
| Engine mutation | none | Read-only | - |
| Scheduler/Night caller | observation built per round (`runner/play.ts` / provider loop) | Fresh view | Executed |
| Persisted state/invariants | reads `extendedSystems.wellbeing`, `workerSeams`, `workOrders` | No hidden state | Holds |
| Observation | `Observation.owner`, `readiness`, `alerts`, `deadlines`, `notices` | Rich | Observable |
| Ledger/NAV | owner readout has no money fields; NAV separate | n/a | - |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- OWN-12 (Medium): `get_owner_status` publishes only the workload band, not the hours used/budget/cap, remaining hours, overtime band, span usage, or an enabling tool; an agent calling the obvious status tool sees less than the observation.
- OWN-15 (Low): `WORKER_ILLNESS`/`WORKER_INJURY` notices omit `enablingTool`, so the recovery tool (`rest_worker`, `delegate_work_order`) must be guessed.

## Proposed regression scenarios

- Positive: owner at 11 h used, 3 direct reports -> `get_owner_status` returns `ownerHoursUsed: 11`, `remainingHours: 1`, `spanUsed: 3`, `spanLimit: 10`.
- Negative: no wellbeing seam -> neutral payload without inventing hours or span.
