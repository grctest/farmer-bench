# Stage 1 — Orientation

**Question.** Does the field readout expose wet-canopy days, prior-potato history and blight
pressure *before* treatment decisions?

## What works (source-verified)

- `get_field_status` publishes a `blightPressure` numeric and a copy of `cropQuality` on the
  field row — `src/farmbench/tools/registry/observability.ts:1112-1114`
  (`blightPressure: field.cropQuality?.blightPressure ?? null`).
- The same readout publishes the four-season `fieldHistory` with `cropId`, `yearIndex` and
  optional `yieldPerAcre` — `observability.ts:1115-1121`. History is bounded to four entries in
  `src/farmbench/engine/field-history.ts:45`, so a prior-potato-season count is reconstructible
  by the agent.
- Wet-canopy truth is readable: `leafWetnessHours` and `infectionPressure` are on the stand row
  (`observability.ts:685-686`), and `rotationPathogenPressure` is published explicitly
  (`observability.ts:689-695`) using `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`.
- An actionable card is published when pressure is high: `blightProtectantWindow` gives
  `startDay`, `endDay`, `blightPressure` and `enablingTool: 'spray_field'`
  (`observability.ts:868-888`, gated on pressure ≥ 0.3 and a published flowering day).
- The alert layer adds a crop-bound spray-window alert that reads the *same persisted blight
  pressure* and offers `spray_field` — `src/farmbench/engine/observe-alerts.ts:1433-1451`
  (`sprayWindowPressure = field.cropQuality?.blightPressure ?? stand.infectionPressure ?? 0`
  for potato), via `src/farmbench/engine/pests.ts#cropSprayWindowAlert`.
- Observation-level forecast and scouting alerts are wired: `pestForecastAlerts`
  (`observe-alerts.ts:2134`, wired at `observe-views.ts:5078`) and `pestObservationAlerts`
  (`pests.ts:735`, wired at `observe-views.ts:5077`) both expose treatment thresholds with an
  enabling `spray_field` / `scout_field` tool.
- A forward grade forecast is readable before lifting: `potatoFieldCureForecast` is called with
  persisted blight pressure in `src/farmbench/engine/observe-views.ts:3480-3521` and exposed as
  `cureForecast` with `enablingTools: ['harvest_field', 'store_root_crop']` on grade risk.
- **design-intent:** `lat.md/precision-agronomy.md#Pest pressure` and `lat.md/weather.md#Forecasts`
  describe exactly this observability contract (pest alerts in the observation tail, p10/p50/p90
  forecast bands, enabling tools).

## Gaps for the agent (source-verified)

- `blightPressure` is published as an opaque 0..1 number. Its components — the 10–30 °C
  temperature envelope, `min(1, precip/4)` moisture, stage canopy weight and the
  `priorPotatoSeasons × 0.08` rotation term from
  `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` — are not broken out on the field
  row. The separately published `rotationPathogenPressure` is a *different* helper and is not the
  rotation input actually used by `potatoBlightPressure`, so a careful agent can be misled about
  why pressure is high.
- No **rolling wet-canopy-day count** exists anywhere in `src/` (searched `wetCanopyDays`,
  `blightPressure`, `leafWetnessHours`, `priorPotatoSeasons`). `leafWetnessHours` is a per-stand
  snapshot, not a count of mild wet days; the agent cannot directly observe the "mild wet canopy
  days" accumulation the persona is asked to reason about.
- Pressure is only persisted on the Night phase (`agronomy.ts:1564-1570`), so intra-day reads show
  the last Night's value; this is consistent with the phase clock but should be disclosed.

## Fix

- `src/farmbench/tools/registry/observability.ts` field row: alongside `blightPressure`, publish a
  `blightPressureBasis` block (`temperatureFactor`, `moistureFactor`, `canopyWeight`,
  `rotationTerm`, `sourceDay`) derived from the same helper inputs, and a rolling
  `mildWetCanopyDays` counter persisted on the field by `createAgronomySystem`. Mark the block
  `settlementInput: false` if it is advisory, and keep the existing `blightProtectantWindow` card
  as the actionable surface.

## Evidence

`observability.ts:685-695, 868-888, 1112-1121` · `observe-alerts.ts:1433-1451, 2134-2223` ·
`observe-views.ts:3480-3521, 5077-5078` · `crop-quality.ts#potatoBlightPressure` ·
`field-history.ts:45` · `lat.md/precision-agronomy.md#Pest pressure` · `lat.md/weather.md#Forecasts`.
