# Stage 1 — Orientation

**Design intent.** `lat.md/weather.md#Daily weather` and `lat.md/tool-domains.md#Schema fallbacks` require the agent to see the expected regime and water baseline through `get_climate`, `get_field_status` and observation reads.

**Exposed / reachable / functional**

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1670`) returns `state.climate.regime`, bounded history, catalog definition and last-update coordinates. The climate system (`src/farmbench/engine/weather.ts#createClimateSystem` :944) now installs a real regime on the first tick via `#advanceClimateState` (:890), so year zero is not neutral.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:184`) exposes per-field `soilWaterMm`, `waterFilledPoreSpace`, `rainMmLast24h/48h` and `seasonPrecipMm` — the realized water baseline.
- `buildObservation` (`src/farmbench/engine/observe.ts:1179`) publishes `weather` with `isWetDay`, `pWetTomorrow`, `meteorologicalSeason`, `amesAnchorGapMm`, `solarAnchorGapMj` (`observe-views.ts:1000-1026`) and `climate` with regime/severity/end (`observe-views.ts:1052-1066`).

**Broken / missing for an AI agent**

- The observation's `amesAnchorGapMm` is computed from a **single day's** precipitation (`observe-views.ts:1021-1024`) against a cumulative seasonal expectation (`calibrated-weather.ts#amesPrecipitationAnchorGapForSeason` :53-66); it is not a usable baseline at orientation time.
- `get_climate`'s description still says "empty regime ... in neutral year zero" (`advanced-systems.ts:1674-1676`), contradicting the live behavior — a misleading agent-facing hint.

**Fix.** Compute the anchor gap from a season-to-date accumulator on `FarmState`/field (`seasonPrecipMm`), and update the `get_climate` description to state that year zero carries a real catalog-backed regime.
