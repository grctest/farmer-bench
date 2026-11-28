# Humidity / leaf-wetness disease farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready — humidity, leaf wetness and infection pressure are live and settle into lot quality/grade, but pressure is published only after the same-night debit and there is no forecast/threshold for pre-loss decisions.**

Lens: Humidity and rain setting canopy leaf-wetness hours that drive disease infection pressure. Persona: an AI agent playing a fixed-seed (`"1"`) 365-day season through the public tool surface, with no live model provider. This is a **source-first re-audit against the current tree**: every section-4 symbol was opened and its callers traced. Evidence tags: `[source-verified]` = direct file/symbol read; `[runtime-probed]` = probe executed with Node 26 type-stripping (no `bun` binary); `[committed-artifact]` = checked-in reference/golden file. No source, tests, config, `lat.md/`, prompts, or golden/reference artifacts were modified.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Humidity/rain and pressure visible; wetness forecast/threshold not.
- [stage-2-humidity-signal.md](stage-2-humidity-signal.md) — Humidity is real and variable, not a neutral default.
- [stage-3-leaf-wetness.md](stage-3-leaf-wetness.md) — Wetness hours are same-day estimates without multi-day carry-over.
- [stage-4-infection-pressure.md](stage-4-infection-pressure.md) — Pressure settles into lot quality/grade, but is published after the debit and is profile-gated.
- [stage-5-decision.md](stage-5-decision.md) — Scout/spray tools exist, but no pressure-driven recommendation is published.
- [stage-6-greenhouse-parallel.md](stage-6-greenhouse-parallel.md) — Covered-crop humidity matters, but control is coarse and unforecast.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a synthetic yield injection.

## Key design docs

`lat.md/weather.md#Daily weather`, `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/crops.md#Greenhouse climate and IPM`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, root `README.md`.

## Key symbols

`weather.ts#relativeHumidityForDay`, `#NEUTRAL_RELATIVE_HUMIDITY_PCT`; `pests.ts#diseaseInfectionPressure`, `#leafWetnessHours`; `greenhouse-climate.ts#greenhouseDiseaseFactor`; `agronomy.ts#fieldPestQuality`; `crop-completion.ts#diseaseSeverityYieldFactor`; `observe.ts#buildObservation`.

## What works (source-verified / runtime-probed)

- [runtime-probed] Seed-1 relative humidity is non-neutral and variable (46.5–86.8%), confirming a real humidity signal.
- [source-verified] `greenhouseDiseaseFactorForDay` blends live outside RH by mode and `greenhouseSettlementDiseaseFactor` is called by agronomy (`greenhouse-climate.ts:215-270`, `agronomy.ts:1174-1178`).
- [source-verified] `leafWetnessHours`/`infectionPressure` are observed (`observe.ts:809`, `observe-views.ts:2058-2060`).
- [source-verified] Humidity-driven infection now reaches the lot for corn/soybean with a grade downgrade (`crop-completion.ts:2050-2064`).

## What is broken or missing for an AI agent (source-verified / runtime-probed / committed-artifact)

- [source-verified] Infection pressure is written to the stand in the same tick the disease debit is applied; no forecast pressure or economic threshold is published, so scouting/treatment cannot precede loss.
- [source-verified] Observation and greenhouse use `dailyWeather`, not regime-aware `weatherForRunDay` used by agronomy.
- [committed-artifact] All seeds unprofitable; the counterfactual is a 160/65 bu/ac injection.

## Findings

6 current (reproducing) findings: Y-01, Y-02, Y-04, Y-05, Y-06, Y-07. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the list of previously reported items that no longer reproduce.
