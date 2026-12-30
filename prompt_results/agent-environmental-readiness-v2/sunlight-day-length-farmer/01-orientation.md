# 01 — Orientation

## Scope

`get_field_status`, `get_climate`: does the agent see latitude/day length, daily solar radiation, GDD progress, and per-crop base temperatures before committing to a planting?

## What works

- **GDD progress** is on the field row: `gddAccrued` is present in `get_field_status` on day 1 (0) and tracks the field's thermal time (`src/farmbench/engine/observe-views.ts`, field row build). Once a stand exists, `get_field_status` publishes `crop.{id,stage}`, `baseTempC`, `upperTempC`, `gddCurve` (target, accrued, stage thresholds), `gddFraction`, `standGddAccrued` and `stageHold` (`observe-views.ts` ~5023–5160; `observe.ts#FieldObservation`).
- **Day length, latitude and daily solar** are on `get_observation`'s field slice: `dayLengthHours`, `latitudeDeg`, `solarMjToday` (and `weather.solarMj`, `weather.tMinC/tMaxC`). Runtime probe day 1 returned `dayLengthHours = 8.996`, `latitudeDeg = 42.03`, `solarMjToday = 8.9`.
- **Per-crop base/upper temperature, GDD target, vernalization flag and stage thresholds** are available *before* planting through `get_crop_guide` (`catalogDetail.gdd = { base_c: 0, upper_c: 25, to_maturity_c_days: 1650, vernalization_included: true }` and `stages`: vegetative 248, flowering 825, grain_fill 1155, mature 1568 for winter wheat). Runtime-probed.
- `get_observation` also exposes `capacity.daylightHours` (calendar-correct day length at 42°N).

## What is broken or missing for an agent

1. **The two tools named in the prompt do not carry the light inputs.**
   - `get_field_status` has no `latitudeDeg`, `dayLengthHours` or solar field at all (runtime day-1 key set: only `gddAccrued` and `vernalization` matched the light/thermal filter; `latitudeDeg`/`dayLengthHours`/`solarMjToday` are only in `get_observation`).
   - `get_climate` returns only `{ regime, history, definition, lastUpdateYearIndex, lastUpdateDay }` — no latitude, no day length, no solar radiation (runtime-probed; `src/farmbench/tools/registry/advanced-systems.ts#climateTool`). On seed 1 year 0 the regime is `null`, so the "climate" read is empty for the first season.
   - The agent must discover that the light parameters live in a third tool (`get_observation`) and that per-crop base temperatures live in `get_crop_guide` — or plant first and read `baseTempC` off the stand afterwards.
2. **Two different day-length numbers are published by the same observation.** `fields[].dayLengthHours = 8.996` (from `chill-photoperiod.ts#dayLengthHours(clock.day, 42.03)`) vs `capacity.daylightHours = 10.995` (from `core/calendar.ts#daylightHoursForRunDay`). They disagree because the first formula expects a January-based day-of-year and receives the March-based run day (see [05-photoperiod.md](05-photoperiod.md)). An agent has no way to tell which is the truth.
3. **`solarMjToday` is a single day's radiation, not a seasonal signal.** There is no tool that presents the solar envelope or its relationship to the Ames anchor except an opaque `solarAnchorGapMj` in the weather block. Likewise, day length is only `today`'s value; the agent cannot read a day-length curve or the solstice direction except by sampling `get_observation` across days.
4. **Vernalization/photoperiod readouts are emitted for every crop.** `get_field_status` sets `vernalizationFraction` and `photoperiodFactor` from the winter-wheat constants regardless of the stand's crop, so a day-neutral crop (e.g. corn) shows `vernalizationFraction: 0` and a winter-wheat photoperiod factor (see [04-vernalization.md](04-vernalization.md) and [05-photoperiod.md](05-photoperiod.md)).

## Evidence

- Runtime probe (`seed 1`, day 1):
  - `get_field_status(F-001)` light/thermal keys = `["gddAccrued","vernalization"]`
  - `get_observation().fields[0]` = `{ dayLengthHours: 8.995765366136348, latitudeDeg: 42.03, solarMjToday: 8.9, gddAccrued: 0, capacity.daylightHours: 10.994831302411985 }`
  - `get_climate().data` keys = `["regime","history","definition","lastUpdateYearIndex","lastUpdateDay"]`, `regime: null`
  - `get_crop_guide(cropId: "winter_wheat")` → `gddTarget: 1650`, `catalog.gdd: { base_c: 0, upper_c: 25, to_maturity_c_days: 1650, vernalization_included: true }`
- Source: `src/farmbench/engine/observe-views.ts` (field row `dayLengthHours`/`latitudeDeg`/`gddCurve`/`stageHold`), `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry/observability.ts#getFieldStatus`, `src/farmbench/tools/registry/advanced-systems.ts#climateTool`, `src/farmbench/core/calendar.ts#daylightHoursForRunDay`, `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours`.
- Docs: `lat.md/crops.md` (Crop development), `lat.md/weather.md` (Daily weather), `lat.md/tool-catalog.md` (Observation and memory).

## Fix

- Add `latitudeDeg`, `dayLengthHours` (the calendar-correct one), `solarMjToday` and the stand's `gddCurve` to the `get_field_status` field row, and add `latitudeDeg`, `dayLengthHours` and `solarMj` to `get_climate` (`advanced-systems.ts#climateTool`).
- Publish one day-length authority and derive both reads from `core/calendar.ts#daylightHoursForRunDay`.
- Gate the `vernalizationFraction` / `photoperiodFactor` readouts on the stand's response class (winter wheat / `vernalizationIncluded`).
