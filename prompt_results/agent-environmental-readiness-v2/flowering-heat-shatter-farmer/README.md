# Flowering-heat / shatter farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready — heat and shatter factors are live and settled, but grain heat thresholds are unreachable in the example year and there is no steering tool.**

Lens: Heat at anthesis cutting grain set and dry weather driving shatter loss before harvest. Persona: an AI agent playing a fixed-seed (`"1"`) 365-day season through the public tool surface, with no live model provider. This is a **source-first re-audit against the current tree**: every section-4 symbol was opened and its callers traced. Evidence tags: `[source-verified]` = direct file/symbol read; `[runtime-probed]` = probe executed with Node 26 type-stripping (no `bun` binary); `[committed-artifact]` = checked-in reference/golden file. No source, tests, config, `lat.md/`, prompts, or golden/reference artifacts were modified.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — GDD/flowering projections visible; heat and shatter risk not forecast.
- [stage-2-stage-tracking.md](stage-2-stage-tracking.md) — GDD reaches anthesis, so heat can be tied to stage.
- [stage-3-planting-steer.md](stage-3-planting-steer.md) — Planting settles, but no tool steers anthesis away from hot windows.
- [stage-4-flowering-heat.md](stage-4-flowering-heat.md) — Stage-specific factor is live but grain thresholds are unreachable on audit seeds.
- [stage-5-late-dryness-and-shatter.md](stage-5-late-dryness-and-shatter.md) — Shatter settles, but risk is not visible pre-harvest and drydown is regime-blind.
- [stage-6-harvest-settlement.md](stage-6-harvest-settlement.md) — Factors reach bushels, but no factor breakdown is reported.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a synthetic yield injection.

## Key design docs

`lat.md/crops.md#Planting timing and weather losses`, `lat.md/weather.md#Climate regimes`, `lat.md/season-workflows.md`, `lat.md/information-programs.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, root `README.md`.

## Key symbols

`timing-curves.ts#floweringHeatFactor`, `#floweringHeatYieldFactor`, `#shatterLossFactor`; `phenology.ts#stageForGdd`, `#predictedFloweringDayFor`, `#CALIBRATED_DAILY_GDD`; `agronomy.ts#createAgronomySystem`; `calibrated-weather.ts#CALIBRATED_EXTREMES`; `crop-completion.ts`; `runner/lifecycle-drivers-environmental.ts#cropLens`.

## What works (source-verified / runtime-probed)

- [source-verified] `floweringHeatYieldFactor` is applied at flowering and anthesis heat can kill the stand (`agronomy.ts:1310-1324,1404-1415`).
- [source-verified] `shatterLossFactor` is called at harvest settlement (`crop-completion.ts:1660`) with a calibrated soybean curve (`calibrated-weather.ts:471-481`).
- [source-verified] `predictedFloweringDay` is derived and published (`phenology.ts:23-50`, `observe-views.ts:2070-2072`).

## What is broken or missing for an AI agent (source-verified / runtime-probed / committed-artifact)

- [runtime-probed] Seeds 1/2/3 peak at 32.8/33.2/33.6 °C with 0 days ≥35 °C and best ≥35 streak 0 — the 35/36/38 °C grain rules and 5-day kill never fire.
- [source-verified] `get_planting_thermal_advice` is phantom and flowering projection uses flat `CALIBRATED_DAILY_GDD = 12`.
- [committed-artifact] All seeds unprofitable; the counterfactual is a 160/60 bu/ac injection.

## Findings

6 current (reproducing) findings: F-01, F-02, F-03, F-04, F-05, F-06. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the list of previously reported items that no longer reproduce.
