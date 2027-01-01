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

## Implementation status (2026-12-31)

All findings in scope are implemented and verified in source and targeted tests.

| Id | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Medium | Implemented and verified (already fixed in current source; re-verified) | `src/farmbench/engine/bin-entry.ts#gateAndPerformBinEntry` (shared structure-dust gate), `performBinEntry`; both `tools/registry/operations.ts#bin_entry` and `tools/registry/storage.ts#enterBin` call the shared gate | `tests/unit/grain-bin-dust-fire.test.ts` — "F-03: bin_entry also enforces the structure dust-load refusal", "F-02: manage_storage enter_bin refusal is logged instead of a harness error" (pass) |
| F-02 | Medium | Implemented and verified (already fixed in current source; re-verified) | `tools/registry/labor.ts#get_worker_exposure` now reads `weatherForStateRead` with `weatherForRunDay` fallback (climate regime + year index), matching `rollInjury`/`get_safety_status` | `tests/unit/engine/worker-heat-safety-readiness.test.ts` — "get_worker_exposure heat factor matches the regime-aware safety read" (pass) |
| F-03 | Medium | Implemented and verified | `tools/registry/observe.ts#get_safety_status` publishes per-worker `injury`/`illness`/`workersCompCovered`, `workersComp` totals (`coveredHands`, `uncoveredHands`, `premiumCents`, `claimsCents`), and a widened `recentNotices` filter that now includes `WORKER_INJURY`, `WORKER_COMP_CLAIM`, `WORKER_ILLNESS`, `BIN_ENTRY_DENIED` and `BIN_DUST_FIRE_LOSS` | `tests/unit/v6-labor-compliance-farmer.test.ts` — "F-03 get_safety_status publishes injury, illness, comp and notices" (pass); `tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts` — "F-03 get_safety_status surfaces bin notices and claims" (pass) |
| F-04 | Low | Implemented and verified | `src/farmbench/engine/safety.ts#safetyInspectionStatus` (new) exposes due/completed/last-inspection/pending state from completion markers + schedule; `get_safety_status` now returns `inspection` (due, completedThisYear, lastInspectionDay/YearIndex, pendingItemId, intervalDays, bookingTool, completingTool); `engine/observe-alerts.ts` calls `safetyInspectionDue` for the deadline sweep | `tests/unit/engine/worker-heat-safety-readiness.test.ts` — "inspection deadline uses safetyInspectionDue cadence" (pass); `tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts` — "F-04/F-07 inspection status is disclosed and booking is per-year" (pass) |
| F-05 | Low | Implemented and verified (already fixed in current source; re-verified) | `src/farmbench/engine/labour-compliance.ts#labourFilingAnnualLiabilityCents` uses `min(cap, max(assessed, followUp))`; `advanceLabourComplianceNight` charges only the uncovered remainder over `penaltyCents + priorObligationCents`, so preview equals settlement | `tests/unit/v6-labor-compliance-farmer.test.ts` — "F-04 late-filing preview equals the final ledger settlement", "F-04 preview includes an already-charged unfiled obligation" (pass) |
| F-06 | Low | Implemented and verified | `tools/registry/workforce.ts#manage_workforce` `hire` branch now guards with `externalLaborAllowed` (`EXTERNAL_LABOR_DISABLED`); `runner/dispatcher.ts` action-aware gate blocks `manage_workforce` with `action/verb = hire` when external labor is disabled (in addition to `EXTERNAL_LABOR_GATED_TOOLS`) | `tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts` — "F-06 manage_workforce hire respects the external-labor policy" (pass) |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/safety.ts#scheduleSafetyInspection` is now per-crop-year idempotent (no-op when a pending inspection or the `safety_inspection_done:<year>` marker exists); `tools/registry/labor.ts#schedule_safety_inspection` reports the existing item id and checks idempotency before the cash gate | `tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts` — "F-04/F-07 inspection status is disclosed and booking is per-year" (pass); `tests/unit/engine/safety-waste-depth.test.ts` — "booking is idempotent; completion marks and notices" (pass) |
| F-08 | Low | Implemented and verified | `tools/registry/operations.ts#bin_entry` description now states a denied entry records a `BIN_ENTRY_DENIED` notice without an incident charge; `get_safety_status.recentNotices` now surfaces `BIN_ENTRY_DENIED` | `tests/unit/agent-readiness-v6-worker-safety-ppe-farmer.test.ts` — "F-08 bin_entry description matches safe denial behaviour" (pass) |

### Intentional behaviour changes

- `schedule_safety_inspection` is now idempotent per crop year (previously only per `(yearIndex, dueDay)`): a second booking for the same year, whether a different due day or after completion, is a zero-cost no-op returning the existing item id when pending.
- `manage_workforce action=hire` now returns `EXTERNAL_LABOR_DISABLED` when `runConfig.allowExternalLabor` is false, including via the dispatcher gate.
- `get_safety_status` response is additive only: new `inspection` object, `workers` array, `workersComp` totals, and additional notice codes in `recentNotices`.

### Observed unrelated test failures (not caused by this remediation)

Targeted runs of adjacent test files showed pre-existing failures in untouched code:
`tests/unit/engine/worker-heat-safety-readiness.test.ts` ("chore hours feed the Night injury roll"), `tests/unit/grain-bin-dust-fire.test.ts` ("F-07: nextDaySpoilagePct is zero for a dry lot"), and three unrelated `tests/unit/v6-workforce-compliance.test.ts` cases (catalog/chain/honey issues). These are outside this report's F-01..F-08 scope and were left untouched.

