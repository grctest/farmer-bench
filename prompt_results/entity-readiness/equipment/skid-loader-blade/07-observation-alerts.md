# Stage 7 — Observation and alerts

**Stage verdict: Fully functional (source-verified).** `get_machinery_status`
and the observation layer disclose the blade's condition, hours, attachment
state, service clock and next enabling tool. No runtime probe was performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days.

## Requirement

`get_machinery_status`, configure status and `buildObservation` disclose the
blade's condition, hours, attachment state, service due and next enabling tool.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| Status tool exposed | pass | source-verified | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (order 43, phase `'*'`, no availability gate) |
| Condition + hours | pass | source-verified | `condition`, `engineHours`, `hoursUntilService`, `dueInHours`, `dueInKm`, `odometerKm` |
| Attachment / configure state | pass | source-verified | `attachmentId`, `headerId`, `configure`, `installedOptions` |
| Service / repair state | pass | source-verified | `maintenanceScheduled`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds` |
| Fuel / cold regime | pass | source-verified | `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `coldStartRiskPct`, `freezing`, `inFuelRegime`, `coldExposureApplicable` |
| Lessee / lay-up state | pass | source-verified | `leased`, `leaseExpiryYearIndex`, `leaseExpiryDay`, `leaseRemainingDays`, `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp` |
| Resale / NAV readout | pass | source-verified | `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears` |
| Observation machine view | pass | source-verified | `src/farmbench/engine/observe.ts#buildObservation` → `infrastructure.machines[]` with `condition`, `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours`, `grounded`, `available`, `layUpStructureId`, `readyTick`, `enablingTool` |
| Observation work-order view | pass | source-verified | `workOrders` rows carry `machineHoursUntilService` and `machineServiceDue` |
| Service alert | pass | source-verified | `src/farmbench/engine/observe-alerts.ts`: `machine:condition_service` (≥10/30 points above `GROUNDED_CONDITION`, `enablingTool: repair_machine`), `shop:due_service` deadline (`schedule_maintenance`); Night `SERVICE_DUE` notice |
| Cold / mud / lay-up alerts | pass | source-verified | `machine:cold_start` (≥25%, `refuel`), `machine:mud` (≥2 h, `get_field_status`), `machine:laid_up` (`unlay_machine`) |
| Paused-order recovery hint | pass | source-verified | `src/farmbench/engine/observe-views.ts` maps `machine breakdown` → `repair_machine` + `activate_work_order`, `machine refuel` → `refuel` + `activate_work_order`; `vehicle` fuel reserve view |
| Next enabling tool integrity | pass | source-verified | hints resolve through `validateRegisteredToolReference` / `ENABLING_TOOL_NAME_ALIASES` |

## End-to-end trace

- **Exposed** — `get_machinery_status` and `get_observation` are phase `'*'`
  reads; `get_work_orders` is paged and phase `'*'`.
- **Reachable** — no prerequisite; the blade row appears as soon as it is owned.
- **Executed** — handlers project `state.machinery.machines` and the derived
  alert/deadline builders; no state mutation.
- **Effective** — the published numbers come from the same helpers the engine
  settles with (`machineHoursUntilService`, `machineGrounded`,
  `coldStartFailureRisk`, `resaleValueAtCondition`), so a read cannot disagree
  with the gate.
- **Observable** — condition, hours, attachment and enabling tools are present
  on both the status tool and the per-round observation.
- **Settled and durable** — read-only; nothing changes state.
- **Repeatable** — deterministic projections of persisted state.

## Notes

- `buildObservation` does not publish `engineHours` or `attachmentId` on the
  per-round `infrastructure.machines` slice; the agent must call
  `get_machinery_status` for those two fields. That is a discoverable step
  (the observation includes an `enablingTool` hint), not a blocker.
- No runtime probe was performed.
