# Gate 6 - Observable and actionable

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days. No probe authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_machinery_status` (phase `*`), `get_upkeep`, `get_work_order_resume`, `get_night_resume_plan`, `get_action_capacity`; notices through `get_observation`/`get_notices`. |
| Registration/availability predicate | Registered in machinery/observe/scheduler domains; status is available in every phase. |
| Handler | `tools/registry/machinery.ts#get_machinery_status`; `observe.ts#buildObservation`; `observe-views.ts#buildObservationTail`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE`. |
| Engine mutation | Read-only; observation projects persisted state. |
| Scheduler/Night caller | Observation rebuilt per round; notices written by the Night/dispatch passes. |
| Persisted state | Everything published is read from persisted machine/order/field state. |
| Observation/alert | See the disclosure list below. |
| Recovery action | Each alert names an enabling tool where the mapping exists; otherwise the raw pause reason is shown. |
| Buyer/disposal gate | `saleQuoteCents` and `bookValueCents` are published in status. |
| Ledger/NAV settlement | Status publishes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`; NAV is `computeNav`. |
| Exact source symbol | `machinery.ts#get_machinery_status` (lines 638-827); `observe-views.ts#ASSET_WATCH_AFFECTS_BY_PAUSE_REASON`; `#ASSET_WATCH_TOOL_BY_PAUSE_REASON`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE`. |
| Evidence class | source-verified |

## Disclosed

- Condition, engine hours, hours/due-in-hours until service, odometer and
  km until service, outOfService, readyTick, partsStatus, repair time/vendor,
  persisted `repairResumeWorkOrderIds`.
- Fuel tank, capacity, reserve, usable, low-reserve, winter diesel, cold-start
  risk and freezing basis, cold-exposure applicability (tank OR
  `winterExposureEligible`).
- Laid-up year/day, sprayer lay-up, calibration days, attachment/header and
  configure, installed options, leases and expiry.
- Sale quote, book value, full-condition basis, estimated age.
- Notices: `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`,
  `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`,
  `MACHINE_FIRE`, `MACHINE_LAID_UP`, `SERVICE_DUE`, calibration notices,
  `REPAIR_COMPLETED`, `MACHINE_DELIVERED`, `FROZEN_GROUND`.
- Work-order tail alerts name `repair_machine` for a breakdown pause and
  `refuel` for a dry-tank pause, with `requires` gates.

## Gaps

1. A `paused_operator` order whose reason is `DUE_SERVICE:...` falls through to
   the raw reason string with **no enabling tool** (the mapping handles
   `machine breakdown`, `machine refuel`, `operator_exhausted` and
   `operator no longer qualified` only). It is also never auto-resumed:
   `autoResumeDecision` refuses operator pauses unless `allowOperatorResume`,
   which the Night plan does not pass. The agent must infer
   `schedule_maintenance` + `resume_work_order` (F-01-10).
2. `FUEL_RESERVE_LOW` notice id is `NOTICE-FUEL_RESERVE_LOW-<machineId>` with no
   day/year, so a second dry-down after refuel is suppressed for the rest of the
   run (F-01-04, prior audit, still open).
3. The spill alert `MACHINE_SPILL` is unreachable (F-01-05).
4. Implement fouling has no status field and no alert; `get_machinery_status`
   does not publish `lastCleanoutDay`/`foulingPct` (F-01-09).

## Verdict: PARTIAL (source-verified)

The status surface and most notices are actionable with named enabling tools.
Three named consequences are not disclosed in time - or at all - and one pause
reason strands an order without a recovery hint.
