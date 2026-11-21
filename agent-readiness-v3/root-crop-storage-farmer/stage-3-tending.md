# Stage 3 — Tending (blight, spray, scouting, irrigation)

## Intended behavior

`lat.md/precision-agronomy#Scouting` and `#Pest pressure` describe paid scouting and GDD/leaf-wetness pest models; `lat.md/compliance-trade#Application label checks` says product labels are enforced as data (rate, crop stage, buffer, re-entry, resistance) via `checkApplicationLabel`; `lat.md/land-water#Water rights` bounds irrigation by right, well capacity and energy cost. For this persona the load-bearing signal is the potato late-blight pressure that feeds the cure grade (`lat.md/crop-operations#Quality grading`).

## What works now

Seed-1 probe (day 55–70, potato stand at `emergence`):

- `scout_field {fieldId:'F-001'}` now returns the **cure-driving** signal: `disease`, `pestQuality`, an `epidemiology` profile (`potato_late_blight`, kind `disease`), and crucially `blightPressure` with `blightPressureSource:'blight_cure_model'` (`src/farmbench/tools/registry/field-work.ts:642`). v2 NEW-4's "two divergent disease signals, only the wrong one observable" is closed: the observable reading is now the one priced by `potatoCureOutcome`/`potatoBlightQuality`.
- `get_field_status` carries the same `cropQuality.blightPressure` into the standing view (`src/farmbench/engine/agronomy.ts` writes `fieldCropQuality` nightly; `crop-quality.ts#fieldCropQuality`).
- **A legal blight product exists** (v2 RC6 fixed). `src/farmbench/catalog/data/products/crop_protection.json` defines `fungicide-blight` ("labelled for potato only, vegetative through flowering, 1.2 L/ac, 7-day PHI, 4h rainfast, 20m buffer"), and `src/farmbench/engine/application-constraints.ts:573` gives it a label with `crops:['potato']`, indexed by `CROP_PROTECTION_LABELS_BY_CROP` (`:590-609`). `work-order-label-checks.ts#applySprayLabelChecks` can now ask "legal on potato at this stage".
- `spray_field` dispatches and enforces the economic-threshold gate: with a recent low scouting reading (`disease:0.08`) it returns `BELOW_ACTION_THRESHOLD` with `enablingTool:'scout_field'` — a designed, observable gate, not a crash.
- `irrigate_field {fieldId, mm:10, machine_id, operatorId}` returns `OK` (or `queued` when the machine is busy), creating a real irrigation work order; water-right/fees post through the standard settlement path.

## What is broken or missing now

No tending blocker remains. Notes:

- In the seed-1 probe, scouting at `emergence` was below the treatment threshold, so the blight protectant decision could not be exercised as a *positive* spray in that window. The product and label are available; an agent must scout again when pressure rises and then spray. The gate is a threshold, not a missing path.
- `blightPressure` was `0` in this seed's weather; blight is a real but weather-dependent pressure (`src/farmbench/engine/pests.ts#diseaseInfectionPressure`, `agronomy.ts` nightly quality). The absence of pressure is not a wiring defect.

## Exact fixes

None required. If a deterministic "protectant applied" test is wanted, add a regression that seeds a high-`blightPressure` field, scouts above threshold, and sprays `fungicide-blight`, asserting the label passes at `vegetative`/`flowering` and the REI gate is recorded via `src/farmbench/engine/application-constraints.ts#reiEntryOutcome`.
