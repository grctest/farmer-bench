# Stage 6 — Label gates

**Scope:** `spray_field`, `activate_work_order`, and harvest/re-entry paths;
verify crop/stage windows, annual rate, buffer, wind, rainfast, PHI, REI,
supervisor override consequences, and non-destructive recovery.

**Stage result (static):** the label gate is a single authority and the
PHI/REI/plant-back/buffer cuts are hard gates; process cuts are priced (strict
refuses). One low-severity gap (F-41-4, `STAGE_WINDOW`). Not runtime-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Single gate | `checkApplicationLabel(label, conditions)` runs wind, drift, inversion, rainfast, temperature, max rate, annual rate, RUP certification, stage cutoff, crop label, stage window, plant-back, pollinator, buffer, PHI and REI | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | source-verified |
| Exposed label read | `get_crop_protection_label` reads the label table, stage ladder and `REI_OVERRIDE_MODES`; `get_spray_stop_status` publishes `labelGateInputs` with `strict: true` | `registry/w3-read-tools.ts`; `observe.ts` | source-verified |
| Hard blocks (standard) | `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}`; refusal code `LABEL_VIOLATION` | `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`, `#isBlockingLabelReason`; `createSprayWorkOrder` | source-verified |
| Hard blocks (strict) | `STRICT_BLOCKING_LABEL_REASONS` adds `STAGE_CUTOFF`, `POLLINATOR`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `WIND_SPEED`, `DRIFT_OFF_TARGET`, `RAINFAST`, `INVERSION` | `work-order-label-checks.ts` | source-verified |
| Priced cuts (standard) | `applySprayLabelChecks` records each violation via `recordViolation` and emits warnings; under-rate (`< 0.85 × max`) adds `spray_label` and trains resistance | `work-order-label-checks.ts#applySprayLabelChecks`; `application-constraints.ts#subLabelRateOutcome` | source-verified |
| Annual rate | `annualAppliedForField` is crop-year scoped via `sprayRateYearIndex`; `annualMaxRateLbPerAcre` checked in `checkApplicationLabel` | `work-order-label-checks.ts`; `application-constraints.ts` | source-verified |
| Buffer / sensitive geometry | `sprayLegalContextWithBuffer` prefers persisted harvest, REI, plant-back and sensitive-distance facts; `bufferMet` uses label or max(label, requested) | `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`; `application-constraints.ts#bufferMet` | source-verified |
| Wind / inversion / rainfast | `sprayDecisionWeather` derives wind mph, temperature, inversion, dry hours; `DRIFT_MIN_WIND_MPH = 5`; drift gate `sprayDriftDecision` (risk tolerance 0.25) can refuse before booking | `crop-operations.ts#sprayDecisionWeather`; `application-constraints.ts#DRIFT_MIN_WIND_MPH`, `#driftOffTarget`; `community.ts#sprayDriftDecision` | source-verified |
| PHI | harvest completion checks `harvestAllowedOrdinal(appliedOrdinal, label.phiDays, harvestOrdinal)`; breach sets `phiViolated`, downgrades to sample grade and records a `spray_label` violation | `src/farmbench/engine/crop-completion-harvest.ts` PHI block | source-verified |
| REI | spray completion stamps `field.rei.untilTick = reiUntilTickFromHours(ticks, 12)`; activation blocks re-entry with `SAFETY_BLOCK` when inside REI | `crop-operations.ts`; `registry-work-order-activation.ts#activateOperationWorkOrder`; `application-constraints.ts#reiUntilTickFromHours` | source-verified |
| Supervisor override | override requires `supervisorOverride`/`reiOverride: supervisor_override` plus a non-empty `reiAcknowledgedBy`; applies `reiOverrideConsequence`: `spray_label` violation, fatigue +15, morale −10, injury 2 days, notice `REI_OVERRIDE_ILLNESS` | `application-constraints.ts#reiOverrideConsequence`; `registry-work-order-activation.ts`; `crop-interventions.ts#reiEntryOutcome` | source-verified |
| Override modes | `REI_OVERRIDE_MODES` admits only `blocked` or `supervisor_override` (no bare boolean) | `src/farmbench/engine/state/foundation-seams.ts#REI_OVERRIDE_MODES` | source-verified |
| Non-destructive recovery | every refusal returns the pre-call state plus a code and enabling tool (`enablingTool: scout_field`, `activate_work_order`, etc.); `spray_field` report includes `resistance`/`seedbankPct` | `field-work.ts`, `work-order-label-checks.ts`, `field-work-resistance.ts` | source-verified |
| Scheduler/Night caller | REI stored at completion; PHI evaluated at harvest completion; label violations persist for the inspection lottery | `crop-completion.ts`; `crop-completion-harvest.ts`; `compliance.ts` | source-verified |
| Persisted state | `field.rei`, `plantBack*`, `sprayRateByProduct`, `sprayRateYearIndex`, `sprayDamage`; `violations[]` | `field-state.ts`; `compliance.ts` | source-verified |
| Invariants | `assertFieldChemicalState` for chemical bands | `invariants.ts` | source-verified |
| Observation/alert | `labelGateInputs` (`strict: true`) on `get_spray_stop_status`; `sprayLabelPolicy`; PHI/REI in field status; PHI violation notice | `observe.ts`; `observe-views.ts` | source-verified |
| Ledger/NAV | violations enter the inspection lottery; PHI lowers grade and therefore lot value; REI override is not a cash charge | `compliance.ts`; `harvest.ts#harvestGrade`; `markets.ts#sellSpotLot` | source-verified |

## Trace notes

- **Single authority.** The same `checkApplicationLabel` is called at booking,
  in `get_field_status`/`get_spray_stop_status` reads, in zoned blocks and in
  the harvest PHI check, so a booked pass and an observation cannot disagree.
- **Persisted facts win.** `sprayLegalContextWithBuffer` prefers persisted
  harvest/REI/plant-back/sensitive-distance facts over caller hints; a caller
  cannot waive an active REI/PHI/plant-back stamp.
- **Recovery.** A refused spray returns `state` unchanged with a specific code
  (`LABEL_VIOLATION`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`,
  `RESISTANCE_LIMIT`, `ENABLING_TOOL_REQUIRED`, `PRECONDITION_FAILED`) and an
  enabling tool; none corrupt state.

## Gaps

- F-41-4: `STAGE_WINDOW` is produced by the single label gate but is in neither
  the blocking set nor the violation map, so a stage-window breach is silently
  allowed (only `fungicide-blight` has a stage window today; the weed herbicide
  labels use `stageCutoffStage`).

---

## Post-remediation note (2026-12-31)

F-41-4 was already fixed in current source and is verified (2026-12-31): `STAGE_WINDOW` is strict-blocked and mapped to `spray_stage`/`stage_window`.
