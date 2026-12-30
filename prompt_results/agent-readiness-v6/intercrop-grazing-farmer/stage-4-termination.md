# Stage 4 — Termination

## Scope

`terminate_intercrop` (`M/A/E`) with `fieldId`/`field_id`. Verify minimum age, one-time
termination, per-cover N credit, residue, forage removal, zoned-field behaviour and year-boundary
timestamps. Keep this direct companion path distinct from `terminate_crop` work-order cover
termination.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed (registry) | order 153, `terminate_intercrop`, domain `field_work`, phase `M/A/E`, no `placeholder`, no `available`/`prerequisite` | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` | source-verified |
| Exposed (schema) | closed field_work schema admits `fieldId`/`field_id`; unknown keys rejected | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | handler finds an active `field.intercrop` (or a bound `terminate_cover` work order); no equipment, labor-capacity, cost or certification gate | `src/farmbench/tools/registry/intercropping.ts`; `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified |
| Executed (handler) | active companion → `terminateIntercrop(state, fieldId, clock)`; declined → `ENABLING_TOOL_REQUIRED` with `enablingTool: terminate_crop`, `alternativeTool: start_work_order`, `workOrderOperation: terminate_cover` | `src/farmbench/tools/registry/intercropping.ts` | source-verified |
| Executed (age gate) | `age = (yearIndex - plantedYearIndex)*365 + day - plantedDay`; `< INTERCROP_MIN_TERMINATION_AGE_DAYS` (30) → `PRECONDITION_FAILED` | `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `#coverTerminationReady`, `#INTERCROP_MIN_TERMINATION_AGE_DAYS` | source-verified |
| Executed (one-time) | `terminatedYearIndex !== undefined` → `PRECONDITION_FAILED`; termination stamps `terminatedYearIndex`/`terminatedDay`; a replant overwrites the object, which re-arms termination | `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `#plantIntercrop` | source-verified |
| Effective (N credit) | `nitrogenKgHa = profile.nitrogenCreditKgHa` (clover 55, vetch 70, rye 25, oats 20, cover_mix 43) applied through `applyNutrients(field.soil, { nitrogenKgHa })`; **not** derived from standing biomass and **not** through `coverCropNitrogenCredit` | `src/farmbench/engine/intercropping.ts#terminateIntercrop`; `src/farmbench/engine/soil.ts#applyNutrients`, `#coverCropNitrogenCredit` | source-verified |
| Effective (residue) | `residueKgHa += biomassKgHa * 0.6` where `biomassKgHa = field.forageKgHa ?? 0` | `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified |
| Effective (forage removal) | `forageKgHa: 0` (also clears any co-existing `cover_mix` stand biomass) | same | source-verified |
| Zoned-field behaviour | termination acts on whole-field `field.soil`/`field.forageKgHa`, not per zone; the standard cover path has zone-specific credits (`zonedCoverTerminationNitrogenKgHa`) that this path does not consult | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` | source-verified |
| Year-boundary timestamps | stamps `terminatedYearIndex`/`terminatedDay` and computes age across `yearIndex*365`; a day-336 plant is eligible on day 1 of the next year (age 30) | `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified |
| Distinction from `terminate_crop` WO | `applyFieldOperationCompletion('terminate_cover')` runs `applyCoverTermination` first, then calls `terminateIntercrop` if an active intercrop remains — so a field with both a cover_mix stand and an intercrop posts **two** N credits and two residue additions | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` lines ~1676–1690 | source-verified |
| Scheduler/Night | none on the direct path; a `terminate_cover` work order can also call this via `applyFieldOperationCompletion` | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Observation/alert | `intercropAlerts` stops for the terminated field; `field:*:cover_ready` requires `coverTerminationReady`; after termination both clear | `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`; `src/farmbench/engine/intercropping.ts#intercropAlerts` | source-verified |
| Ledger/NAV | no cash posting; the soil N credit increases future nutrient supply but is not valued directly in NAV; residue feeds later organic-matter/erosion reads | `src/farmbench/engine/intercropping.ts#terminateIntercrop`; `src/farmbench/engine/soil.ts` | source-verified |
| Return payload | `{ fieldId, costCents: 0 }` only — no N credit or residue in the response | `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified |

## Prior-finding re-check

- **C-60-1 (prior Critical: terminate_intercrop refused a standing companion) — resolved in
  current source.** The handler's first branch finds the active `field.intercrop` and calls
  `terminateIntercrop`, which terminates directly. Evidence: source-verified.
- **M-60-1 (prior: cover-ready alert missing) — resolved in current source.** `enterpriseAlerts`
  emits `field:<id>:cover_ready` with `requires: 'terminate_intercrop'` and `enablingTool:
  'terminate_intercrop'`; `salesAlertEnablingTool` maps that id. Note the emitter is
  `enterpriseAlerts`, not `fieldDecisionProjection` as the prompt note states (report drift).

## Defects

- **F-60-05 (Medium) — dead `boundTerminate` branch and wrong code.** When a field has no active
  companion but a `terminate_cover` work order exists, the handler does not refuse with
  `ENABLING_TOOL_REQUIRED`; it falls through to `terminateIntercrop`, which returns
  `UNKNOWN_FIELD` for a field that exists but has no intercrop. The "alternative path" never
  terminates a cover.
- **F-60-02 (Low) — second N-credit authority / no rye immobilization.** Companion termination
  applies a fixed profile credit and never consults `coverCropNitrogenCredit` (3% of biomass) or
  `cerealRyeImmobilizationPenaltyLbAc`; `cerealRyeImmobilizationPenaltyLbAc` has no caller that
  reads a persisted intercrop record (only `cornNitrogenRecommendation` when a caller supplies
  `coverCropId`/`coverTerminationDaysBeforePlanting`, which no live tool does).
- **F-60-08 (Medium) — fixed N credit regardless of biomass and replant re-arm.** A companion
  grazed down to 800 kg/ha still banks the full 55 kg N/ha; replanting resets
  `terminatedYearIndex`, so one field can bank the "one-time" credit repeatedly every 30 days.
- **F-60-06 (High) — cover_mix double bank.** A field with both a `cover_mix` `cropStand` and a
  `cover_mix` companion banks `COVER_MIX_NITROGEN_CREDIT_LB_AC` via `applyCoverTermination` and
  the 43 kg/ha companion credit via `terminateIntercrop` in one `terminate_cover` completion.
- **F-60-12 (Low) — whole-field only / zoned drift.** `terminateIntercrop` ignores zones and
  zeroes `forageKgHa` for the whole field, which can wipe a co-existing cover stand's biomass.

## Gate result

**Partially functional.** Direct termination, age gate, one-time stamp and N credit work;
the N-credit authority, zoned parity, response observability and work-order composition do not.

