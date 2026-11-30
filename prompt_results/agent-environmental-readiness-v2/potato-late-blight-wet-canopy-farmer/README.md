# potato-late-blight-wet-canopy-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Weather/rotation blight pressure and quality are live in agronomy and reach harvest grade and cure; the prior dead/seam, missing forecast and missing observation suspicions stay resolved. Four gaps remain (1 Medium-High, 2 Medium, 1 Low): intervention never moves persisted pressure, no paired counterfactual, single-day saturating pressure, and cure/timing grade authority disagreement.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: mild wet canopy days and prior potato seasons drive late-blight pressure into potato quality and harvest grading

## Design docs read first

`lat.md/crops.md#Crop quality and rotation memory` — potato blight and quality memory. `lat.md/precision-agronomy.md#Pest pressure` — disease pressure helpers. `lat.md/weather.md#Daily weather` — temperature and wetness. `lat.md/crops.md#Yield and harvest` — grading and cure outcome. root `README.md`.

## Key source symbols (source-verified)

- crop-quality.ts#potatoBlightPressure, #potatoBlightQuality, #potatoBlightTimingAdjustment, #potatoCureOutcome (:125), #harvestGradeForCrop
- agronomy.ts:1094-1098 (pressure), :1278 (quality); crop-completion-harvest.ts:928 (timing), :1154 (grade)
- pests.ts#pestForecastAlerts (observe-alerts.ts:1433), #pestObservationAlerts (observe-views.ts:2863)
- market-system.ts settlement path

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Pressure](stage-2-pressure.md) · 3. [Intervention](stage-3-intervention.md) · 4. [Quality](stage-4-quality.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 4 (1 High, 2 Medium, 1 Low); 1 resolved since the prior audit

1. **High** — Spray/variety never changes persisted blight pressure.
2. **Medium** — No paired counterfactual for this lens.
3. **Medium** — Single-day pressure saturates early.
4. **Low** — Cure grade and timing grade can disagree on one lot.
- **Resolved:** Dead pressure/quality seam, no forecast, no blight observation.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
