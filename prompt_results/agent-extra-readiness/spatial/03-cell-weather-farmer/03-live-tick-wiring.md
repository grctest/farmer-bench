# Stage 3 — Live tick wiring (does the delta reach water/running-day state?)

## Intent from the docs

- `lat.md/spatial-realism.md#Grid truth` — rasters advance in dirty chunks every phase,
  Night included; ticks mark dirty chunks on work/rain/hail; quality closes from running-day
  accumulators at Night only.
- `lat.md/spatial-internals.md#Cell kernels` — the grid tick runs water/ET/GDD/nutrient in
  every phase; kernels are pure per-cell functions.
- `src/farmbench/engine/spatial/grid-tick.ts` header — runs after scheduler, before livestock;
  no grid ref → state returned by reference.

## What works (source-verified)

- Gate: `grid-tick.ts#gridTickEnabled` requires a field with both `gridRef` and `zones`;
  `applyGridTickToState` returns the input state by reference when disabled (:1581), so a
  non-gridded field is correctly excluded (scope guardrail).
- Caller chain:
  `engine/tick.ts#runTick` → `engine/systems.ts` agronomy system tail →
  `grid-tick.ts#applyGridTickToState` (:1570) → `runCellKernels` (:1652-1691) →
  `updateDirtyChunks` (:1663) → **`cellDelta` (:1002-1016) and `cellWeatherInputs` (:1017-1022)**
  on every dirty cell of every dirty chunk (:1000-1001).
- Dirty sources are unioned before the kernel: work-order coverage chunks (:1792-1811), rain
  (`local.precipMm > 0` → `markAll`, :1812), active hail event (`markAll`, :1813-1815), and
  zone-commit deltas (:1818-1830). Night re-applies its own kernel slice before the close
  (:1711).
- The delta values are **written, not merely computed**:
  - `cellInputs.precipMm` feeds `waterCellTick` (:1042-1050) and the result is stored to
    `layers.moistureMm[cellIndex]` (:1051).
  - `cellInputs.tMinC/tMaxC` feed `gddTick` (:1120-1126) and `thermalQuality` (:1058-1065).
  - `gddAccum[cellIndex]` advances by `gddTick` (:1130-1133, default path).
  - All six `runningDayQ` channels and both tick-weight arrays accumulate per cell
    (:1200-1216); `thermalUnweighted`/`thermalCount` (:1217-1220) feed the zero-GDD Night
    fallback.
  - `waterEtMm`/`waterPrecipMm` diagnostics accumulate (:1238-1239) and are published in the
    Night `GridDayCloseReceipt` (:1500-1501).
- Night closes dirty cropped chunks with `closeDayCell` (:1433-1438), writes `qDay` (:1438),
  rolls zone means with `qDayRollup` (:1482), and stores the canonical per-field
  `GridQualityField` into `state.gridQuality.fields` (:1733-1740, :1861-1863).

## What is broken or missing for an agent

- **M2 — `cellWeatherInputs` has a live bypass parameter.** The helper's optional fifth
  argument `standard?: StandardCellWeather` (`weather-field.ts#cellWeatherInputs`, :321-338)
  returns the standard precip/temp verbatim and discards the per-cell delta. The live tick
  passes only four arguments (`grid-tick.ts:1017-1022`), so the bypass is dormant today, but it
  is a published seam that can silently defeat the whole lens if a caller supplies it.
- The tick's `hailActive` gate is a boolean (`isEventActive(state.events,'hail',clock.ticks)`,
  :1675), which collapses the hail probability to 0/1 downstream (see
  [05-hail-swath.md](05-hail-swath.md)).
- The running-day channels are cleared after the Night close (:1460-1469); the agent-facing
  read path does not consume them (see [01-orientation.md](01-orientation.md)).

## How to fix

- M2: remove the `standard` parameter from `cellWeatherInputs` or gate it with an explicit
  `realism_v1`-incompatible error; if a standard-path caller needs it, add a named wrapper
  (`standardCellWeatherInputs`) so the settlement helper cannot silently skip the delta.
- Keep the inline call; do not re-route `cellDelta` through the advisory
  `standardCellWeatherFor` path.

## Evidence

All **source-verified**. Live-caller chain is listed above; exact symbols:
`grid-tick.ts#applyGridTickToState`, `#runCellKernels` (inner closure), `#updateDirtyChunks`,
`weather-field.ts#cellDelta`, `#cellWeatherInputs`, `kernels.ts#waterCellTick`,
`#accumulateQualityTick`, `#closeDayCell`.
