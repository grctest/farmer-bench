# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

## Scope

`noShowProbFor`, `rollInjury` and `resignationRisk` remove availability and loads
stay queued or reassignable. CDL failure, overloaded truck, frost axle breach,
empty fuel reserve, queue timeout and failed review each reject specifically
without losing inventory or minting cash, and none crash the harness.

## Trace

- **No-show**: scheduler `rollTaskAttendance` → `no_show` → `pauseWorkOrder`
  (`operator_no_show`), notice with reassign hint; order retains bound lot.
- **Injury/illness**: `rollInjury` / `rollWorkerIllness`; scheduler pauses
  `operator_exhausted`; `workerAvailable` false.
- **Quit**: Night `resignationRisk` → `employed=false` + `WORKER_QUIT` notice;
  order pauses on next tick.
- **Failed review**: `verifyTask outcome=bad`; `haulReview` recorded, score
  falls, recoverable.
- **Gate rejections**: specific codes (`WAGE_OUT_OF_BAND`, `PAYLOAD_EXCEEDED`,
  `AXLE_FROST_LIMIT`, `GVW_BREACH`, `FUEL_EMPTY`, `FUEL_RESERVE_INSUFFICIENT`,
  `REGULATORY_BLOCK`, `DELIVERY_DEFERRED`, `NOT_AT_ELEVATOR`,
  `NO_CAPABLE_EQUIPMENT`, `PPE_REQUIRED`).
- **Inventory/cash safety**: rejected `haul_load` returns before freight; a
  haul completing without grain emits `HAUL_SOURCE_UNAVAILABLE` and does not
  mint a receipt lot.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| No-show removes availability | scheduler | source-verified | Pass |
| Injury removes availability | `rollInjury` + `workerAvailable` | source-verified | Pass |
| Quit removes availability | Night quit roll | source-verified | Pass |
| Loads stay queued/reassignable | pause + `delegate_work_order` | source-verified | Pass |
| Specific rejection codes | activation/scheduler | source-verified | Pass |
| No inventory loss on reject | pre-state returned | source-verified | Pass |
| No cash mint on reject | no ledger post before gate | source-verified | Pass |
| Recovery hint names real tool | `reduce_bushels`/`reschedule` unregistered | source-verified | **Fail — LOG-03** |

**Stage verdict: Fully functional (static), with enabling-tool defect LOG-03.**
