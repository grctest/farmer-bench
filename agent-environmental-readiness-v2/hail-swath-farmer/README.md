# Audit: The hail-swath farmer (v2, original re-analysis)

## Verdict

**Partially ready.** Core gap: `createAgronomySystem` floors every field's hail intensity at the event's regional intensity (`Math.max(hailDamageForField(...), hailActive ? hailRegionalIntensity : 0)` at `src/farmbench/engine/agronomy.ts:954-963`), so on an active hail day all fields take the same hit and swath placement cannot change damage, replant, or NAV.

- **Lens:** wind-driven hail swaths; per-field geometry/exposure multipliers rather than a uniform regional storm.
- **Method:** read the prompt + root `README.md` + all non-test `lat.md/*.md` docs, then re-derived every finding from current `src/**` (no old findings copied). Pure-function seed-1 probes ran via `node` type-stripping; a full dispatcher/driver year could not be re-executed because `bun` reads of `src/**` intermittently raise injected `EIO` and a full facade import pulls a broken `@sinclair/typebox` path. No live model provider was invoked. Profit claims rest on the committed `docs/reference/scripted-year-baseline.json`.
- **Scope:** crops/field operations only; no flood/wind/heat except as they accompany hail; no fertility/irrigation/marketing; home life and succession out of scope.

## Stage documents

| Stage | Doc | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial |
| 2. Swath geometry | [stage-2-swath-geometry.md](stage-2-swath-geometry.md) | Partial |
| 3. Per-field intensity | [stage-3-per-field-intensity.md](stage-3-per-field-intensity.md) | **Broken** |
| 4. Damage | [stage-4-damage.md](stage-4-damage.md) | Partial |
| 5. Response | [stage-5-response.md](stage-5-response.md) | Partial |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Works |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Partial |

## Key docs and symbols

- `lat.md/weather#Field weather`, `lat.md/spatial-realism`, `lat.md/crops#Yield and harvest`, `lat.md/tool-domains#Schema fallbacks`, `lat.md/tool-catalog#Observation and memory`.
- `src/farmbench/engine/weather.ts#hailSwathIntensity` (:1152), `#hailDamageForField` (:1197), `#fieldLocationFromId` (:1132).
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` (hail block :934-999, kill :1074-1081, telemetry :1155-1189).
- `src/farmbench/engine/yield.ts#hailDamageFactor` (:362). `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` (:64), wired at `src/farmbench/engine/spatial/grid-tick.ts:547`.
- `src/farmbench/engine/observe-views.ts:1230-1305`, `src/farmbench/tools/registry/observability.ts:184-310`, `src/farmbench/engine/observe-alerts.ts:828-835`.

## What works

Wind-aware per-field swath geometry exists and is seeded (`weather.ts#hailSwathIntensity`); a seed-1 probe gave swath intensities `0.00 / 0.59 / 0.70` across three fields on day 200 with wind direction 141°. Event severity now scales regional intensity via `HAIL_EVENT_INTENSITY` (`crop-zones.ts:1150`), the stage-weighted `hailDamageFactor` is live, the kill is gated on `HAIL_KILL_THRESHOLD = 0.6`, storm damage is observable through `get_field_status`, a hail alert names an enabling tool, and quality reaches harvest/NAV.

## What is broken

The regional floor makes those per-field differences irrelevant once a hail event is active (medium severity = 0.7 > kill threshold 0.6, so every young stand dies on every field). No hail forecast or wind direction is exposed to the agent, the exposure-multiplier seam is never written, the per-cell swath is wind-blind, and there is no field-level swath counterfactual.

Full ranked evidence and fixes: [findings-and-fixes.md](findings-and-fixes.md).
