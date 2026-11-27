# Stage 4 — Damage

**Verdict: Functional.** Swath intensity is converted into stage-weighted quality loss and a hard young-stand kill, both real state mutations on the field's crop stand.

## Design intent

`lat.md/crops#Yield and harvest` lists `hailDamageFactor` among 0–1 multipliers; `lat.md/weather#Field weather` says hail damage feeds crop outcomes.

## Traced caller chain

`agronomy.ts:1232-1240` → `hailDamageFactor({intensity: hailFieldIntensity, stage})` (`yield.ts:416-435`) → `physicalQualityRaw ... × hailQualityFactor` (`:1241-1276`) → `advanceFieldCrop` → `stand.cumulativeQuality`; kill branch `hailFieldIntensity >= HAIL_KILL_THRESHOLD (0.6)` and stage emergence/vegetative → `stage='failed', deathCause='hail'` (`:1369-1376,1417-1431`).

## What works (source-verified)

- `hailDamageFactor` uses stage weights (emergence 0.85, vegetative 0.7, flowering 0.6, grain_fill 0.45, mature 0.25) and returns `1 − intensity × weight` (`yield.ts:424-435`), so later stages lose less.
- `hailDamagePct` telemetry is written to the stand (`agronomy.ts:1465-1467`) and surfaced by `get_field_status` (`tools/registry/observability.ts:626`) and observation (`observe.ts:794`).
- A hard kill is a real mutation that removes future GDD accrual and sets near-zero cumulative quality (`agronomy.ts:1417-1431`).

## What is broken / missing for an AI agent (runtime / source)

- `[runtime-probed]` No hail event on seed `"1"`, so `hailQualityFactor = 1` and no kill occurs; damage differentiation is unobservable in the example year.
- The kill threshold 0.6 is reachable only for high/medium severity inside a strong swath with multiplier ≥ ~1; `HAIL_EVENT_INTENSITY.medium = 0.7` and peak swath up to 1 give 0.7, so a medium event can kill a young stand, but a low event (0.45) cannot — a sharp, unpublicized cliff.
- `hailDamagePct` is recorded only when `hailFieldIntensity > 0` (`agronomy.ts:1465`), so a field with zero swath and no background has no explicit "clean" signal.

## How to fix

Publish the kill threshold and severity band in `get_hail_outlook`; add a graded survival factor instead of a hard 0.6 cliff if partial survival is intended; record `hailDamagePct: 0` for clean fields so absence is distinguishable from missing telemetry.
