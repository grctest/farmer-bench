# Findings and fixes

Re-derived from the current tree on 2026-12-29 for `prompts/scenario-prompts/46-worker-safety-ppe-farmer.md`.

Evidence class: **source-verified** for every row. No runtime dispatcher or season probe was executed.

## Ranked findings

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | Medium | **Bin-entry parity gap.** `manage_storage action=enter_bin` calls `authorizeStorageEntry` (dust-load refusal/warning) for lots with a `storageStructureId`; `bin_entry` skips it and goes straight to `performBinEntry`. The two public entry surfaces therefore enforce different gates. | Move the `authorizeStorageEntry` check into `engine/bin-entry.ts#performBinEntry` (derive `storageStructureId` from the lot) so both handlers share one authority; delete the duplicate pre-check in `tools/registry/storage.ts#enterBin` or keep it delegating to the same function. |
| F-02 | Medium | **Heat readout uses a different weather authority than settlement.** `get_worker_exposure` (`tools/registry/labor.ts:2158`) derives `temperatureC` from `dailyWeather(seed, day)` (no climate regime, no year index) while `rollInjury` (`engine/labor-system.ts:246`) and `get_safety_status` use `weatherForStateRead`/`weatherForRunDay`. The per-worker heat factor can disagree with the Night roll. | Replace `dailyWeather(seed, state.clock.day)` with `weatherForRunDay({ seed, climate: state.climate, yearIndex: state.clock.yearIndex, day: state.clock.day })` (or a shared helper) in the `get_worker_exposure` handler. |
| F-03 | Medium | **Safety status omits injury and workers-comp state.** `get_safety_status` returns incidents, PPE, heat, strain and certs but no active worker `injury`/`illness`, no `workersCompCovered` flag, no claim total, and its `recentNotices` filter drops `WORKER_INJURY`, `WORKER_COMP_CLAIM`, `BIN_ENTRY_DENIED` and `BIN_DUST_FIRE_LOSS`. (Injuries are visible via `get_observation.readiness.crew[].injury`.) | Extend `get_safety_status` data with per-hand `injury`/`illness`, comp cover and last-claim summary from `state.labour`/`state.workerSeams`, and widen the notice code filter (or return the unfiltered recent safety notices plus their codes). |
| F-04 | Low | **Dead inspection-interval authority.** `safetyInspectionDue` (`engine/safety.ts:244`) has no production caller; the live deadline is a fixed `day >= 90-60 && !safety_done:<year>` rule (`engine/observe-alerts.ts:1153`) whose `enablingTool` is `get_safety_status`, which does not disclose inspection due/completed state or the booking tool. | Either persist `lastInspectionDay/YearIndex` written by `completeSafetyInspection` and call `safetyInspectionDue` from the deadline sweep, or delete the dead helper and publish due state + `schedule_safety_inspection` in `get_safety_status`. |
| F-05 | Low | **Filing liability preview overstates the actual charge.** `fileLabourFiling` reports `annualLiabilityCents = min(cap, priorCharged + penalty + followUp)` and `get_labour_compliance_status` repeats it via `labourFilingAnnualLiabilityCents`, but `advanceLabourComplianceNight` charges only `max(0, followUp - penalty)`. A 1-day-late minimum-wage filing previews 4,500c and settles 3,000c. | Choose one authority: either make the Night follow-up additive and compare `fileLabourFiling` + `advanceLabourComplianceNight` on the same total, or change the preview to `min(cap, max(initial, followUp))` for a filed-late record. |
| F-06 | Low | **External-labor policy bypass.** `EXTERNAL_LABOR_GATED_TOOLS` (`tools/tool-codes.ts:96`) lists `hire_worker` but not `manage_workforce`; the dispatcher gates on tool name (`runner/dispatcher.ts:1236`) and the shared hire handler never calls `externalLaborAllowed`, so `manage_workforce action=hire` still hires when `allowExternalLabor = false`. | Add an `externalLaborAllowed(state)` guard to the shared hire path (or the `manage_workforce` `hire` branch) and gate that branch in the dispatcher. |
| F-07 | Low | **Inspection booking is only per-day idempotent.** `schedule_safety_inspection` keys on `(yearIndex, dueDay)`; re-booking a different day, or re-booking after completion, charges 5,000c again and creates a second schedule item. | Make booking per crop year: reject/no-op when a pending safety inspection exists or the `safety_inspection_done:<yearIndex>` marker is present. |
| F-08 | Low | **Bin-entry description overclaims an incident.** `bin_entry` says "a denied entry records a safety incident", but `performBinEntry` deliberately records only a `BIN_ENTRY_DENIED` notice plus a `BinEntryState` row (no `state.safety.incidents` increment, no 5,000c cost). | Align the description with the implemented safe-denial behaviour (or call `recordSafetyIncident` if an incident is intended). |

## Not raised as a finding (verified positions)

- WS-03 is resolved: the generated `set_worker_schedule` provider schema now exposes `shiftHours`, `timeOffDays`, `housing` and `escalationContact`/`escalation_contact`.
- `buy_ppe` exposes `ppe_id` in the provider schema; the `ppeId` spelling validates through the alias path, so the persona's call shape works.
- `hire_worker` never grants certifications; `train_worker`/`manage_workforce`/`attemptCertification` are the single earned path.
- Night heat, strain, PPE and fatigue roll consume persisted state; the ledger paths for certification, PPE, fines, premiums and claims are balanced.

## Regression scenarios (one positive and one negative per finding)

| Id | Positive scenario | Negative scenario |
|---|---|---|
| F-01 | Store a lot in a structure whose dust load is at/above the refusal threshold; both `bin_entry` and `manage_storage action=enter_bin` return the refused code and write no loss. | A clean structure permits entry on both surfaces and records exactly one `BinEntryState` row. |
| F-02 | Under a non-normal climate regime, same-day `get_safety_status.heatFactor` equals `get_worker_exposure.exposure.heatFactor` and the Night `heatInjuryFactor` input. | A hand's readout heat factor never changes when the day's calibrated `tMaxC` is unchanged. |
| F-03 | After an injury Night, `get_safety_status` reports the worker's injury and the matching `WORKER_COMP_CLAIM` notice. | A healthy crew reports no injury and no comp claim. |
| F-04 | Book and complete an inspection: the deadline clears and `get_safety_status` reports `due:false` with the completing tool. | An uninspected year raises exactly one deadline naming a callable enabling tool. |
| F-05 | File `minimum_wage_report` one day late; after next Night the `fines` ledger total equals the previewed `annualLiabilityCents`. | Filing exactly on the due day charges zero and returns a zero liability preview. |
| F-06 | With `runConfig.allowExternalLabor = false`, both `hire_worker` and `manage_workforce action=hire` reject and leave cash and roster unchanged. | With external labor allowed, both surfaces hire successfully. |
| F-07 | Two `schedule_safety_inspection` calls in one year result in one booked item and one 5,000c posting. | Booking the same day twice is a zero-cost no-op. |
| F-08 | A denied entry increments `binEntries`, emits the notice and leaves `state.safety.incidents` and cash unchanged (description matches). | A valid entry passes all gates and records `allowed:true`. |

