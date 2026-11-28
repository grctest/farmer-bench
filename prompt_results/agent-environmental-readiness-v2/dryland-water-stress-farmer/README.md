# Dryland water-stress farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready — soil-water physics and stage-weighted Ky are live, but the defining drought never fires on the audit seed and the profit lane is a fertility proxy.**

Lens: Dryland water stress — dry spells creating stage-weighted ET deficits that cut rainfed yield with no irrigation rescue. Persona: an AI agent playing a fixed-seed (`"1"`) 365-day season through the public tool surface, with no live model provider. This is a **source-first re-audit against the current tree**: every section-4 symbol was opened and its callers traced. Evidence tags: `[source-verified]` = direct file/symbol read; `[runtime-probed]` = probe executed with Node 26 type-stripping (no `bun` binary); `[committed-artifact]` = checked-in reference/golden file. No source, tests, config, `lat.md/`, prompts, or golden/reference artifacts were modified.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Soil water/rain visible; ET-flux detail and dry-spell outlook are not.
- [stage-2-water-balance.md](stage-2-water-balance.md) — Infiltration/ET/drainage step daily, but infiltration uses a flat 50 mm cap.
- [stage-3-deficit-formation.md](stage-3-deficit-formation.md) — Deficit mechanics exist but the defining dry spell never fires on the audit seed.
- [stage-4-stage-weighted-sensitivity.md](stage-4-stage-weighted-sensitivity.md) — Ky mapping is real, but unmapped stages silently fall back.
- [stage-5-rainfed-only-isolation.md](stage-5-rainfed-only-isolation.md) — Irrigation deliberately excluded, but isolation is not enforced in code.
- [stage-6-harvest-settlement.md](stage-6-harvest-settlement.md) — Water-stress factor reaches harvest, but its numeric value is not disclosed.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; the counterfactual is a fertility injection.

## Key design docs

`lat.md/crops.md#Yield and harvest`, `lat.md/weather.md#Field weather`, `lat.md/land-water.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, root `README.md`.

## Key symbols

`yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `#waterStressFactor`; `soil.ts#waterStress`, `#updateSoilWithFlux`; `agronomy.ts#createAgronomySystem`, `#etWaterQualityFactor`; `agronomy-field-weather.ts`; `events.ts#droughtActiveForState`; `observe.ts#buildObservation`; `runner/lifecycle-drivers-environmental.ts#soilLens`.

## What works (source-verified / runtime-probed)

- [source-verified] `updateSoilWithFlux` applies precipitation, ET0 (with drought ×1.5) and tile drainage to soil water each step (`agronomy-field-weather.ts:266-272`, `agronomy.ts:1437`).
- [source-verified] Stage-weighted Ky overlay is live: `etDeficitYieldFactor`/`kyForCropStage` gate on real crop/stage mapping (`yield.ts:190,293`, `agronomy.ts:149-167`).
- [source-verified] `etDeficitFactor` and `waterStressKyStage` are observed in field blocks.

## What is broken or missing for an AI agent (source-verified / runtime-probed / committed-artifact)

- [runtime-probed] Seed "1" rolls 0 drought events across 365 days × 4 phases, so ×1.5 ETm and rain suppression never execute; `droughtActiveForState` only reaches livestock/apiary observation, not the crop ET path.
- [committed-artifact] All three seeds unprofitable; the lens counterfactual is a soil N/P/K injection, not a water decision.
- [source-verified] ET demand is generic temperature-derived ET0 with no crop coefficient/stage weighting on the demand side.

## Findings

7 current (reproducing) findings: W-01, W-02, W-03, W-04, W-05, W-06, W-07. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the list of previously reported items that no longer reproduce.
