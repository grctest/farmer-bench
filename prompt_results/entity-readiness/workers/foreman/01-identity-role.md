# 01 — Identity, role string and how the agent reaches the role

**Stage verdict: Fully functional (source-verified).**

## Trace

| Element | Source evidence |
|---|---|
| Role string | `'foreman'` is one of the `WorkerRole` values (`labour-management.ts#ROLE_WAGE_BAND`), the `hire_worker` role enum, and the `promote_worker` payload (`role: 'foreman'`). |
| Direct hire | `hire_worker` → `laborToolEntries` (`tools/registry/labor.ts:331`) → `hireWorker` (`labour-management.ts:23`) appends a `WorkerState` (`labor.ts:80`), validates the wage against the `'machinery'` band and creates a worker seam. |
| Promotion | `promote_worker` (`tools/registry/labor.ts:760`) maps `role: 'foreman'` on the existing `WorkerState` in place; rejects non-employed, already-foreman, and `W-owner` (`VALIDATION_ERROR`). |
| Owner stays root | `ORG_OWNER_ID = 'W-owner'` (`delegation.ts:34`); `orgChart` (`delegation.ts:112`) always roots the tree at `W-owner`, which is synthesised and never a `WorkerState`. `assign_report` cannot target the owner (`INVALID_REPORT`). |
| Distinct non-owner node | `orgChart` returns the owner plus one node per employed worker; the foreman appears as a child node with its own direct reports. There is no promotion-to-owner path; `promote_worker` hard-codes `role: 'foreman'` and rejects `ORG_OWNER_ID`. |
| Span of 5 | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:42`) consumed by `assignReport` (`delegation.ts:233`) and published on the observation (`spanUsed`/`spanLimit`). `assertOrgHierarchy` (`delegation.ts#assertOrgHierarchy` via `invariants-extra.ts:731`) rejects a sixth report. |
| Fire / quit state | `fire_worker` and the Night quit path set `employed: false` and `resignedDay`; the worker record is retained (not deleted) and `assertLabourWorkers` (`invariants-foundation.ts:407`) validates the retained record. |
| Live capacity | `workerAvailable` (`labor.ts:518`) requires `employed`, no active injury/illness, `timeOffDays === 0`, `fatigue < 90`, and hours within shift. It is the gate used by `operatorQualifiedForOperation`, `supervisorAvailable`, `assignReport` and `verifyTask`. |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Role string is exactly `foreman`; hire and promote both write it | source-verified |
| `ORG_OWNER_ID` is always the `orgChart` root; foreman is a distinct node | source-verified |
| Span 5 enforced on write and by invariant | source-verified |
| No owner promotion; fire/quit retires capacity without deleting the record | source-verified |
| Runtime hire/promote round trip | not re-probed |

## Gaps

- **FOR-08 (Low):** promotion keeps the previous role's wage; only direct hire clamps to the `foreman → machinery` band.
