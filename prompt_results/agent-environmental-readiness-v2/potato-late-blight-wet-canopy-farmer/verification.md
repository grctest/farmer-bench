# Potato late-blight wet-canopy farmer - verification

## Evidence basis

Static source audit of current `src/farmbench` plus the non-test `lat.md` design docs and the root `README.md`. No app run, no dispatcher probe, no live model provider, no full test suite. Runtime statements are marked "runtime not re-probed".

Fixed setup that would apply to a runtime probe: `--seed 1`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Read

- Prompt: `prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md`.
- Docs: all non-test `lat.md` doc files (plans, deferred, tests and cache excluded) plus `README.md`; blight and quality memory are documented in `lat.md/crops.md:65-71` and `lat.md/crop-operations.md:55`, pest profiles in `lat.md/precision-agronomy.md:57`, weather in `lat.md/weather.md`.
- Source: `src/farmbench/engine/crop-quality.ts`, `agronomy.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-interventions.ts`, `pests.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `market-sale-paths.ts`, `markets.ts`, `grade-discounts.ts`, `scoring.ts`; `src/farmbench/tools/registry/markets-specialty.ts`, `market-sale-redirect.ts`, `observe.ts`; `src/farmbench/catalog/data/crops/potato.json`; `src/farmbench/runner/lifecycle-drivers-environmental.ts`; `src/farmbench/validity/persona-lanes.ts`.
- Prior run in the target folder was read and every finding re-checked against current source; line numbers were updated, and PB-8 was promoted from a note inside PB-1 to its own finding.

## Queries used (grep patterns, scoped to src/farmbench or lat.md)

- `potatoBlightPressure|potatoBlightQuality|potatoBlightTimingAdjustment|potatoBlightProtectantWindow|blightPressure`
- `potato_late_blight|PEST_PROFILES|leafWetnessThresholdHours`
- `potatoCureOutcome|potatoFieldCureForecast|storageLossPctPer30Days`
- `POTATO_GRADE_OUTLET_ROWS|potatoOutletGradeDecision|potatoGradeAdvisory`
- `diseaseWindowSprayValue|diseaseResistance|blight_resistance`
- `counterfactual|potato` (runner and validity)

## Verified

- `potatoBlightPressure` is computed each Night from field weather, stage and prior potato seasons and persisted on `field.cropQuality` (`src/farmbench/engine/agronomy.ts:1511-1522`, `1542`; `src/farmbench/engine/crop-quality.ts:63-102`).
- `potatoBlightQuality` multiplies the nightly quality product (`src/farmbench/engine/agronomy.ts:1709`; `src/farmbench/engine/crop-quality.ts:106-109`).
- Harvest reads the persisted pressure into `potatoCureOutcome` and the timing adjustment, and both reach `worstGrade` and `settledValueFactor` (`src/farmbench/engine/crop-quality.ts:913-930`, `2000-2030`; `src/farmbench/engine/crop-completion-harvest.ts:981-1005`, `1169-1178`, `1245-1258`, `1334-1360`).
- Neither spray nor variety is an input to the pressure; no blight-specific resistance trait exists (`src/farmbench/engine/crop-quality.ts:63-102`; `src/farmbench/engine/crop-completion.ts:1057-1063`).
- Leaf wetness is computed after the blight block and not used by it (`src/farmbench/engine/agronomy.ts:1511-1522` vs `1582-1644`).
- `diseaseWindowSprayValue` has no caller and `storageLossPctPer30Days` has no consumer (`src/farmbench/engine/crop-interventions.ts:500-534`; `src/farmbench/engine/crop-quality.ts:132`, `177`, `198`).
- The outlet matrix consumers are advisory only (`src/farmbench/engine/crop-quality.ts:2404-2481`; `src/farmbench/tools/registry/markets-specialty.ts:1606-1617`).
- The retained history is four seasons, so the rotation term saturates (`src/farmbench/engine/agronomy.ts:1519-1521`; `src/farmbench/engine/field-history.ts`).
- No potato-blight counterfactual lens is committed (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522`).

## Not verified

- No 365-day run, no sprayed-vs-unsprayed counterfactual, no measured grade/value/profit delta.
- Real-world calibration of the 10-30 C envelope, the 0.75 temperature weight or the 0.08-per-season rotation term (the source calls the envelope provisional).
- Whether the `potato_late_blight` pest profile and the crop-quality pressure were intended to be one model; only that they are currently two unconnected ones.

## Evidence summary

The pressure and quality helpers are live and reach the lot grade and value, so the dead-seam suspicion is resolved. The remaining defects are the weather-snapshot pressure with no wetness or memory, the inert intervention path for pressure, the advisory outlet matrix, and the missing counterfactual. Verdict: Partial.
