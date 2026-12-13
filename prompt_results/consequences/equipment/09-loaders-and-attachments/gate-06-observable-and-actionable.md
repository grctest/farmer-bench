# Gate 6 - Observable and actionable

Attachment, fuel/service, breakdown, defect, storm, crop and safety alerts
disclose cause, severity, ids, deadline and enabling tool before loss.

## Verified (source-verified)

- Attachment refusal: verdict carries `attachmentId`, `requiredAttachmentId`,
  `attachmentKind`, `overloadRatio`, `wearUpliftPct`, `tipHazardPct`,
  `injuryRiskPct` and `enablingTool: configure_machine`.
- Fuel/service: `FUEL_EMPTY` with reserve and `refuel`; `DUE_SERVICE` with
  `schedule_maintenance`; `MACHINE_OUT_OF_SERVICE` with `repair_machine`.
- Breakdown: paused order surfaces an alert naming `repair_machine` and
  `activate_work_order`.
- Infrastructure: due notices once per asset per year; failure notices once
  per asset per year with `lastFailureNoticeYearIndex`; `get_infrastructure_status`
  and `get_drainage_status` expose condition, due day and failed ids.
- Storm/flood: event notices with damaged ids; `machineColdExposureComparator`
  publishes the exposed-vs-laid-up comparison.
- Fire/spill: incident notices and `respond_to_incident` mitigation.

## Gaps

- The tip/rollover hazard and overload wear are shown as diagnostics in the configure
  result only; no alert exists because nothing settles (F1).
- A construct defect cannot be observed because none is generated (F5).

## Verdict

Actionable for the implemented paths; the hazard diagnostics are advisory only.
