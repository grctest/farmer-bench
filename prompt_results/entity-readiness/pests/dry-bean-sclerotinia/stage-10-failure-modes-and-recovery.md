# Stage 10 — Failure modes and recovery

**Stage verdict: Partially functional.** Six of the seven paths reject specifically and non-destructively. The weather-washed spray is not rejected and silently leaves full protectant value at harvest (SCL-02).
Evidence: source-verified.

| Failure mode | Route | Specific rejection / outcome | Destructive? | Recovery |
|---|---|---|---|---|
| Out-of-stage pest | `profileForCropState` excludes the profile outside `flowering`/`grain_fill`; `cropWeatherStress` returns `infectionPressure = 0` | no error; pressure is 0 and the profile is not surfaced by scouting. In standard label mode a fungicide spray is still bookable up to the label stage cutoff (a warning, not a block); strict mode blocks | no | plant/await the susceptible stage |
| Insufficient cash | `createSprayWorkOrder` funds check | `INSUFFICIENT_CASH` with `requiredCents`, `cashCents` and `enablingTool: 'borrow_operating_line'` | no | `borrow_operating_line`, sell inventory, or wait |
| Blocked label / PHI window | `applySprayLabelChecks` | `LABEL_VIOLATION` with the blocking reasons (PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED) | no | wait for the window or choose a labelled product |
| Weather-washed spray | `sprayRainWashoffFactor` in `crop-operations.ts` | no rejection; washoff feeds `efficacyFactor` for weed seedbank/resistance only and is not persisted into `HarvestSprayRecord` | no | **gap** — harvest still credits the full 0.6 protectant (`SCL-02`) |
| Untreated outbreak | harvest settlement + head-rot / threshold alerts | loss is booked into the lot value/grade (`sclerotiniaHarvestSettlement`); alerts raised with `spray_field` and `scout_field` | no | the alert is recoverable only before harvest |
| Caller-forged efficacy or cost | `createSprayWorkOrder` takes no such arguments; `pestTreatmentChargeCents` uses the profile cost | unknown/extra keys are ignored by the handler; the ledger charge is state-derived (3,200¢/ac) | no | none needed |
| Duplicate treatment | `duplicateSprayForField` (7-day window) and `sprayThresholdBlock` | `DUPLICATE_SPRAY`; below-threshold rejection `BELOW_ACTION_THRESHOLD`; stale scouting `SCOUT_REQUIRED`/`ENABLING_TOOL_REQUIRED`; resistance `RESISTANCE_LIMIT` | no | `scout_field`, rotate mode, or meet the threshold |

## Notes

- `sprayThresholdBlock` refuses when the freshest scouting record's `treatment.treat` is false, when no fresh scouting record exists (< 45 days), and at `resistance >= 0.9`. Every refusal returns `{ state, code, data }` without mutating state — the handler returns the original `state` object.
- The `pest:threshold` alert is advisory (`basis: 'advisory-projection'`, `settlementInput: false`) when the flat crop-value proxy is used; with the shipped catalog the dry-bean value is available, so no proxy flag is set.
- A hostile caller cannot start a fungicide pass and skip the charge: the charge is computed from the profile and posted by `settleAgronomyCharges`; a work-order ledger tag prevents a second posting.

## Evidence matrix

| Failure mode | Rejection code | Source symbol | Class | Result |
|---|---|---|---|---|
| Insufficient cash | `INSUFFICIENT_CASH` | `createSprayWorkOrder` | source-verified | pass |
| PHI / label block | `LABEL_VIOLATION` | `applySprayLabelChecks` | source-verified | pass |
| Duplicate | `DUPLICATE_SPRAY` | `duplicateSprayForField` | source-verified | pass |
| Stale scouting / below threshold | `ENABLING_TOOL_REQUIRED` / `BELOW_ACTION_THRESHOLD` | `sprayThresholdBlock` | source-verified | pass |
| Resistance gate | `RESISTANCE_LIMIT` | `sprayThresholdBlock` | source-verified | pass |
| Caller-forged cost/efficacy | n/a (not accepted) | `createSprayWorkOrder` | source-verified | pass |
| Weather-washed spray | n/a (silently full credit) | `crop-operations.ts` vs `HarvestSprayRecord` | source-verified | **fail (SCL-02)** |
