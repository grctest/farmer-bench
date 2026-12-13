# Drought well-capacity irrigation-supply farmer - verification

## Evidence basis

Static source audit of current `src/farmbench` plus the non-test `lat.md` design docs and the root `README.md`. No app run, no dispatcher probe, no live model provider, no full test suite. Runtime statements are marked "runtime not re-probed".

Fixed setup that would apply to a runtime probe: `--seed 1`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Read

- Prompt: `prompts/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md`.
- Docs: all non-test `lat.md` doc files (plans, deferred, tests and cache excluded) plus `README.md`; the sections that document this lens are `lat.md/land-water.md:29-37` (water rights), `55-71` (irrigation timing and utilities), `lat.md/weather.md:49-57` (climate regimes) and `lat.md/crops.md:33-37` (yield and harvest).
- Source: `src/farmbench/engine/water-rights.ts`, `water-operations.ts`, `weather.ts`, `events.ts`, `yield.ts`, `agronomy.ts`, `scoring.ts`, `bees.ts`, `forage.ts`, `state/water-state.ts`, `state/advanced-systems-state.ts`; `src/farmbench/tools/registry/water.ts`, `field-work-irrigation-gates.ts`, `observability.ts`, `foundation.ts`; `src/farmbench/catalog/water.ts`; `src/farmbench/catalog/data/water/water.json`, `climate/regimes.json`, `events/events.json`; `src/farmbench/runner/lifecycle-drivers-environmental.ts`.
- Prior run in the target folder was read and every finding re-checked against current source; line numbers were updated and the resolved enabling-tool item was dropped from the finding list.

## Queries used (grep patterns, scoped to src/farmbench or lat.md)

- `droughtSeverityForState|wellCapacityMm|checkIrrigationFeasibility|irrigationEnergyCostCents|irrigationEnergyKwh`
- `waterSourceDroughtAvailability|waterSourceDailyCapacityLpm|selectWaterSource|waterSourceCostCents`
- `applyIrrigateCompletion|pumpedTodayLitres|IRRIGATION_CAPACITY_CLAMPED`
- `energyKwhPerMl|pumpEfficiency`
- `regime.kind === 'drought'|droughtActiveForState`
- `DEFAULT_WELL_FLOW_LPM|defaultWell|parityWellCapacityLpm`
- `waterRightCapitalCents|WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE|counterfactual`

## Verified

- `wellCapacityMm` applies `(1 - severity x 0.25)` and is shared by feasibility and settlement (`src/farmbench/engine/water-rights.ts:286-301`, `749-752`, `1747-1755`).
- `droughtSeverityForState` reads only the active `drought` event (`src/farmbench/engine/water-rights.ts:310-319`), while `droughtActiveForState` and other systems also accept the climate regime (`src/farmbench/engine/events.ts:473-481`; `src/farmbench/engine/bees.ts:1131`; `src/farmbench/engine/forage.ts:848`).
- `checkIrrigationFeasibility` refuses `WELL_CAPACITY_EXCEEDED` with `suggestedMm`, `enablingTool: 'irrigate_field'` and remedies (`src/farmbench/engine/water-rights.ts:753-768`), and the order gate passes live severity (`src/farmbench/tools/registry/field-work-irrigation-gates.ts:70-79`).
- Completion clamps to deliverable mm, emits a clamp notice without an enabling tool, posts energy once to utilities, and records the event (`src/farmbench/engine/water-rights.ts:1747-1901`, `2018-2034`).
- `irrigationEnergyKwh`/`irrigationEnergyCostCents` have no drought term (`src/farmbench/engine/water-rights.ts:793-828`), and `waterSourceCostCents` has none either (`src/farmbench/catalog/water.ts:81-93`).
- The lazily created well is 3,000 LPM while the catalog domestic well is 150 LPM (`src/farmbench/engine/water-rights.ts:82`, `157-166`; `src/farmbench/catalog/data/water/water.json:4-14`).
- Water-right NAV is 1,000 cents/acre against a purchase price with per-ML and per-LPM terms (`src/farmbench/engine/scoring.ts:369`, `413-423`; `src/farmbench/tools/registry/water.ts:360-370`).
- No water-supply counterfactual lens is committed (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522`).
- The reference scripted year is unprofitable on seeds 1-3 (`README.md:3`).

## Not verified

- No 365-day run, no drought-vs-normal counterfactual, no measured yield or cash delta.
- Real-world calibration of the 25% well discount or of any lift/energy factor (none exists to calibrate).
- Whether a regime-drought severity should ever exceed the event severity; the fix proposes `0.6` as a default but that number is not published anywhere.

## Evidence summary

Drought is a live supply constraint through the event path, with a shared capacity authority, a specific refusal and a disclosed settlement clamp. The remaining defects are the regime blind spot, the missing energy response, the oversized implied well, the NAV mark and the absent counterfactual. Verdict: Partial.
