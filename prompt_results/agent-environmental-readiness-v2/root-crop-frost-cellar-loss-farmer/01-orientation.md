# Stage 1 - Orientation

Stage question: does the storage readout expose lot temperature, clamp condition and the frost exposure threshold before a cold night?

## What works

- `get_storage_status` publishes per-root-lot `storability`, `curingDays`, `storageLossPct`, `holdingTempC`, `holdingRhPct`, `ventilationOn`, `elapsedHoldingDays` and the catalog `holdingWindowDays`, with a `ROOT_HOLDING_WINDOW_EXCEEDED` alert when the window is passed (`src/farmbench/tools/registry/observability.ts:305-360`).
- The farm observation publishes `rootLotQuality` rows with `grade`, live `clampDays`, configured `clampHoldDays`, `frostProtected` and `storageLossPct`, plus a `CLAMP_HOLD_EXCEEDED` alert once `clampDays > 30` (`src/farmbench/engine/observe.ts:421-471`, exposed at `627-629`).
- Cold-night forecast is available before it happens: `get_weather_forecast` returns up to seven days of point forecasts with `tMinC` intervals (`src/farmbench/tools/registry/observe.ts:496-560`), and the weather view exposes today's `tMinC` (`src/farmbench/engine/observe-views.ts:1765-1810`, `tMinC` at `1798`).
- The loss curve itself is documented: `lat.md/crop-operations.md:55` states `rootFrostExposureLossPct` charges 0.5% per sub-zero degree, capped at 5%, to unprotected root lots.

## What is broken or missing for an AI agent

- **No exposure threshold or projected loss in any readout.** Neither `get_storage_status` nor the field-status observation publishes the per-night loss curve, the current protection gate, or "tonight's projected frost loss" for a lot (RC-6). The agent can see a forecast minimum and a past `storageLossPct`, but must re-derive the curve from docs to decide whether to sell or protect today.
- **Clamp condition is split across two readouts.** `get_storage_status` shows recorded temperature/RH but not `clampCondition` or `frostProtected`; the field-status observation shows `frostProtected` and `clampHoldDays` but not temperature/RH (`src/farmbench/tools/registry/observability.ts:305-360`; `src/farmbench/engine/observe.ts:421-471`). There is no single lot card that shows condition, protection and readings together.
- **The displayed condition is not the condition the Night step reads.** `frostProtected` is rendered as `clampCondition === 'protected'` (`src/farmbench/engine/observe.ts:452`), which is exactly the only input the frost step checks (`src/farmbench/engine/crop-quality.ts:498`) - but nothing tells the agent that the recorded cellar temperature is ignored by that check (RC-4).
- **Recorded temperature/RH are not derived from anything.** They appear only if a caller recorded them and are trusted verbatim (`src/farmbench/engine/crop-quality.ts:1435-1441`); no heated-store model, insulation or weather coupling produces them (RC-5).

## Verdict

Partially exposed. Lots, protection flags and forecasts are visible; the frost risk per lot and the physical meaning of the recorded conditions are not.
