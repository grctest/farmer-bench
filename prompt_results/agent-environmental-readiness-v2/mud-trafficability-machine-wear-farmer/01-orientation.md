# Stage 1 — Orientation

Question: does the agent see soil moisture, frozen state and trafficability?

## What works

- **source-verified** `get_field_status` publishes each field's `trafficable` flag
  (`src/farmbench/tools/registry/observability.ts:588`), `waterFilledPoreSpace`
  (`:638`), `trafficabilityReason` (`:639`), pond depth (`:2488-2491`), drainage state
  (`:634`) and the field water budget (`:635`).
- **source-verified** the per-round `FieldObservation` carries `trafficable`, its
  `trafficableSourceTick`/`trafficableAsOf` stamps, `soilWaterMm`, `soilTemperatureC`,
  `waterFilledPoreSpace`, `pondDepthMm` and `trafficabilityReason`
  (`src/farmbench/engine/observe.ts:1037-1041, 1067-1169`; projected at
  `src/farmbench/engine/observe-views.ts:3523-3536`).
- **source-verified** the environmental derived block publishes
  `trafficabilityByFieldId` with per-field `trafficable`, `reason`, `sprayCode` and
  `harvestCode`, plus a `worstCase` row (`src/farmbench/engine/observe-views.ts:2385-2403`),
  and the weather block publishes the day's `workWindow` verdicts (`:2254-2257`).
- **source-verified** `get_field_microclimate` publishes a per-field `workWindow`
  (spray/outdoor) beside local versus regional weather
  (`src/farmbench/tools/registry/observability.ts:2394-2438`), and
  `get_spray_stop_status` publishes a work-window verdict for one field (`:2825-2869`).
- **source-verified** `get_drainage_status` publishes `trafficabilityReason` with an
  `install_tile`/`repair_tile` enabling tool (`:2510-2512`).

## Gaps

- **source-verified** no "next trafficable day" (or any forecast-derived fit projection) is
  produced anywhere: a repository grep for `nextTrafficable`/`trafficabilityForecast` finds
  no engine symbol. The agent sees today's flag/reason only, though the seeded 7-day weather
  forecast is already published.
- **source-verified** `trafficableSourceTick`/`trafficableAsOf` are stamped with the
  *current* clock at observation time (`src/farmbench/engine/observe.ts:4439-4440`), not the
  tick that wrote the flag; `FieldState` persists no source tick
  (`src/farmbench/engine/state/field-state.ts:45-46`), so the doc comment at
  `observe.ts:1038` overstates what the number is.
- **source-verified** the readout can show apparently contradictory values with no
  explanation: `trafficable: true` beside `trafficabilityReason: 'saturated'` (tile-drainage
  reopen or `field.trafficOverride`), or `trafficable: false` beside `'trafficable'` (active
  flood) come from different inputs in `agronomy.ts:1458-1472`. Neither
  `get_field_status` nor the observation publishes which input decided the flag.

## Fix

- `src/farmbench/engine/observe-views.ts` / `src/farmbench/tools/registry/observability.ts`:
  project a `trafficableBecause: 'soil' | 'drainage' | 'flood' | 'override'` beside the flag
  and a `nextTrafficableDay` from the existing seeded forecast + soil-water budget.
- `src/farmbench/engine/observe.ts`: drop or correct the `trafficableSourceTick` doc, or
  persist the agronomy write tick on `FieldState` and read it here.
