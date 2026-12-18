# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Read tools: `get_infrastructure_status`, `get_structure_status`, `get_drainage_status`, `get_power_status`, `get_automation_status`, `get_sensors`, `get_winterisation_status`, `get_bin_safety_status`; `buildObservation` projects alerts/deadlines/notices. |
| Registration/availability predicate | Reads are phase `*`; every alert's `enablingTool` is normalized through `observe-alerts.ts#noticeEnablingTool`/`resolveEnablingTool` so a text-only agent never sees a phantom tool. |
| Handler | `infrastructure.ts`, `operations.ts`, `info-economy.ts`, `water-operations.ts`, `predation.ts`. |
| Engine mutation | Alerts are derived, not stored separately: `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`, `waterOpsAlerts`, `predationAlerts`, `farm-security.ts#securityAlerts` read the same persisted state the gates read. |
| Scheduler/Night caller | Notices are emitted on the Night pass that creates the state (`advanceInfrastructureNight`, `advancePowerNight`, `advanceSensorDriftNight`, `advancePredationNight`, `advanceWaterOpsNight`). |
| Persisted state | Notice ids carry year/day/asset; `lastDueNoticeYearIndex` and `lastFailureNoticeYearIndex` bound re-emission to once per asset per crop year, cleared by repair. |
| Observation/alert | `INFRASTRUCTURE_INSPECTION_DUE` (enabling `inspect_infrastructure_asset`); `INFRASTRUCTURE_FAILED` and `INFRASTRUCTURE_FAILED_<KIND>` with `failedAssetIds` and enabling `repair_infrastructure_asset`; `PUMP_DEPENDENT_ORDER_BLOCKED`; `POWER_UNAVAILABLE`; `OUTAGE_FUEL_EXHAUSTED`; `SENSOR_DRIFT_DUE`; `PREDATION_EVENT`; `DEAD_STOCK_OVERDUE`; `STORAGE_DUST_WARNING`; `DRAINAGE_RUNOFF_PERSISTED`; `AUTOMATION_ASSET_WORN_OUT`/`AUTOMATION_SERVICE_DUE`; `GENERATOR_LOW_RESERVE`; `security:perimeter-asset-failed`. |
| Recovery action | Every emitted infrastructure notice names its next tool; the status rows also publish `enablingTool` from failed/overdue state. |
| Buyer/disposal gate | Status rows expose `serviceAvailable`, `blockingCode` and `failedAssetIds` so a refusal can be traced to the same asset. |
| Ledger/NAV settlement | None directly; the alerts precede repair postings. |
| Exact source symbol | `infrastructure-assets.ts#advanceInfrastructureNight`; `automation-assets.ts#automationAssetConditionAlerts`; `power-system.ts#lowGeneratorReserveAlert`; `water-operations.ts#waterOpsAlerts`; `predation.ts#predationAlerts`; `farm-security.ts#securityAlerts`; `observe-alerts.ts#noticeEnablingTool`. |
| Evidence class | source-verified |

## Timing and content

- Due notices fire the first Night at or after `dueDay` when the asset was not inspected that year; failure notices fire on the Night the failure is stamped (or the next Night for storm/flood-promoted failures), then once per year.
- The notices carry cause (kind/asset id), affected ids (`failedAssetIds`) and the enabling tool. The explicit numeric deadline is not embedded in the notice; it is published by `get_infrastructure_status` as `overdueDays`/`daysUntilDue`, and the repair tool resolves the episode.
- Automation and power alerts are published on status tools and (for power) the observation tail; the low-reserve alert covers the positive-but-insufficient case because a dry generator is already a `generator_refuel` deadline.

## Verdict

**PASS.** Cause, ids and next action are disclosed before irreversible loss, from the same state the gates read (source-verified). The only weakness is that the due notice itself does not embed the numeric deadline.
