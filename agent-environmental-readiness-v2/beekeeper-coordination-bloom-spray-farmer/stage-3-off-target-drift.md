# Stage 3 — Off-target drift (beekeeper coordination)

**Status: working.** Drift geometry uses live wind and distance and reaches hives.

## Design intent

`lat.md/weather.md#Field weather` documents drift setback/deposition; prompt §3.3 asks whether drift from a neighboring spray reaches adjacent hives.

## What works

- `driftSetbackDistanceM` and `driftDepositionFactor` (`src/farmbench/engine/weather.ts#driftSetbackDistanceM/#driftDepositionFactor`) are imported by `bees.ts:45-50` and called with live `wx.windMs`, `wx.windDirectionDeg` and `fieldLocationFromId(sprayFieldId/seam.fieldId)` (`bees.ts:856-866`).
- The deposition factor is multiplied by `siting.driftExposureFactor` from `assessHiveSiting(siteKind, {neighbourDistanceKm})` (`bees.ts:836-843, 867-870`), so proximity from `nearestSensitiveNeighbour(state)` matters.
- `driftOffTarget` (`application-constraints.ts:282-288`) is also evaluated in the label gate for wind toward sensitive areas (`work-order-label-checks.ts:128-149`; `application-constraints.ts:350-355`), producing a `DRIFT_OFF_TARGET` warning.
- Tool schema exposes `driftOverride`/`driftSetbackM`/`driftDepositionFactor` arguments for planning.

## What is broken / missing

- When field geometry is unavailable, the code silently keeps the catalog `spray_drift_exposure_probability` (`bees.ts:871-873`), which can make drift independent of wind for those fields.
- Drift exposure is evaluated only if `activeSprayOrder` exists and the seam declares a field; a drift roll is skipped for hives without a spray-adjacent site.

## How to fix

Log a notice when geometry is unavailable and fall back to a wind-scaled probability derived from `wx.windMs` rather than a static catalog value.
