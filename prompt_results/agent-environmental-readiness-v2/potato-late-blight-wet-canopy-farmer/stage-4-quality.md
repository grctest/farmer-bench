# Stage 4 — Quality

**Verdict: Fully wired — pressure reaches both the standing-crop quality product and the harvested lot grade.**

## Design intent

`lat.md/crops.md#Yield and harvest` says yield is potential reduced by pests and that harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality`.

## What works

- [source-verified] The nightly agronomy pass multiplies stand pest quality by `potatoBlightQuality(blightPressure)` (`agronomy.ts:1166-1168`); `potatoBlightQuality` is `clamp(1 - 0.6 × pressure, 0.4, 1)` (`crop-quality.ts:93-96`). Runtime probe at pressure 0.8 → **0.52**.
- [source-verified] `potatoCureOutcome` (`crop-quality.ts:123-187`) prices soil warmth, delayed lift, blight and cumulative quality into `grade`, `curingDays`, `storability` and `storageLossPctPer30Days`; at soil 22 °C / 10-day delay / 0.8 pressure / 0.6 quality → **sample, 8 days, 0.534 storability, 12%/30d** (runtime-probed).
- [source-verified] `harvestQualityOverlay` uses persisted `blightPressure` and `potatoCureOutcome` for the potato lot (`crop-quality.ts:801-827`), applying `valueFactor = clamp(0.75 + storability × 0.25, 0.8, 1)` and the cure grade.
- [source-verified] Harvest completion adds the timing adjustment on top (`crop-completion-harvest.ts:911-921`), so the in-window/out-of-window distinction survives into `diseaseFactor`/`diseaseGrade`.

## What is broken or missing for the agent

- [source-verified] The two grade authorities can disagree: `potatoCureOutcome` may settle `US No. 1` while `potatoBlightTimingAdjustment` later stamps `sample` or `US No. 2`; the overlay does not reconcile them into one published lot grade before sale (P-04, low).

## How to fix

- Have `crop-completion-harvest.ts` pass the timing grade back through `potatoCureOutcome` as a grade cap so the lot carries one authoritative grade (P-04).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Quality/timing reach harvest grade (crop-completion-harvest.ts:928/:1154); grade authority split (Low) remains open.
