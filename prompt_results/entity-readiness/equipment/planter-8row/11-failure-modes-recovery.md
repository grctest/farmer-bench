# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional** (source-verified).

Every named failure mode has a specific, non-destructive rejection path, and no
rejected order creates a stand or cash. Recovery is mostly actionable. Gaps: a
couple of rejection payloads omit `enablingTool` (F-10), and the zoned-plant
calibration gap (F-01) means the overdue-planter "failure mode" silently succeeds
with a full stand on the default scenario.

## Evidence matrix

| Failure | Code / path | Enabling tool | Evidence | Result |
|---|---|---|---|---|
| underpowered tractor | `IMPLEMENT_INCOMPATIBLE` (hp reason) | activation payload lacks it (F-10); `checkMachineConfigure` returns reason | source-verified | Pass code / Gap tool |
| untrafficable field | `FIELD_NOT_TRAFFICABLE` | direct payload lacks it (F-10); notice map → `end_day` | source-verified | Pass code / Gap tool |
| frozen field | `FROZEN_GROUND` notice; `coldStartFailureRisk` / `COLD_START_REFUSED` | `end_day` / `refuel` | source-verified | Pass |
| empty seed supply | `INSUFFICIENT_INVENTORY` | `order_input` | source-verified | Pass |
| overdue calibration | `PLANTER_UNCALIBRATED` notice + penalty (whole-field) | `calibrate_equipment` | source-verified | Pass whole-field / Fail zoned (F-01) |
| grounded planter | `MACHINE_OUT_OF_SERVICE` reason grounded | `repair_machine` | source-verified | Pass |
| broken planter | `MACHINE_OUT_OF_SERVICE` / paused `machine breakdown` | `repair_machine` | source-verified | Pass |
| failed cold start | `COLD_START_REFUSED` | `refuel` | source-verified | Pass |
| rejected repair | `INSUFFICIENT_CASH`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `REPAIR_ALREADY_PENDING`, `MACHINE_AT_FULL_CONDITION` | various; `borrow_operating_line` etc. | source-verified | Pass, no debit |
| failed auction | `not_sold`, `NEEDS_RELIST` | `relist_machine_auction` | source-verified | Pass |
| retry rebinds without double-charge | machine/operator bind at activation; seed consumed once (`seedSettled`) | — | source-verified | Pass |
| rejected order creates stand/cash | rejected paths return original `state` | — | source-verified | Pass |

## Complete trace

- Rejections occur before state writes in
  `createOperationWorkOrder` / `createPlantingWorkOrder`,
  `machineCapabilityVerdict`, `resolveMachineBinding`, `repair_machine`,
  `settle_machine_auction`, `calibrate_equipment`, `lay_up_machine`. Each
  returns `{ state, code, data }` with `state` unchanged (or the flagged state
  discarded on rejection).
- Recovery: retry after fixing (`order_input`, `configure_machine`,
  `repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `refuel`,
  `unlay_machine`, `relist_machine_auction`, `borrow_operating_line`).
- Seed consumption is deferred until the order is bound and stamped
  `seedSettled`, so a queued/rejected order cannot double-consume seed; the
  scheduler resumes paused orders through `repairResumeWorkOrderIds` and
  `completeReadyRepairs`.
- No rejection path posts ledger entries; the `buy_machine`/`lease_machine`
  replay marker prevents double charge on same-day retry; repair has a
  `settlementKey`.
- Observations: `get_observation` includes alerts with `enablingTool` from
  `observe-alerts.ts#NOTICE_TOOL_BY_CODE`.

## Findings touching this stage

- F-01 (Critical): overdue calibration is not consumed on the zoned plant path,
  so the expected failure consequence is silently absent there.
- F-10 (Low): `FIELD_NOT_TRAFFICABLE` and the activation hp `IMPLEMENT_INCOMPATIBLE`
  rejections lack `enablingTool`.
