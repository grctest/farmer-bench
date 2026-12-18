# Stage 1 - Orientation

What an agent can learn about light and thermal time before it acts. Evidence is
**source-verified** unless labelled otherwise; no runtime probe was run.

## What works

- The clock/date block publishes `daylightHours` from
  `src/farmbench/core/calendar.ts#daylightHoursForRunDay` (run-day aware, via
  `src/farmbench/engine/observe-alerts.ts#resolveDate`, ~line 341).
- `get_observation` carries a per-field block with `dayLengthHours`,
  `latitudeDeg` (42.03, the Ames anchor), stand `baseTempC`/`upperTempC`,
  `standGddAccrued`, `gddFraction`, `vernalizationFraction` and
  `photoperiodFactor` (`src/farmbench/engine/observe-views.ts#projectFieldBlocks`,
  ~3343-3375; interface `src/farmbench/engine/observe.ts#FieldObservation`,
  ~1067-1077; assembled by `buildObservationContext`, ~4494/4529).
- `get_field_status` publishes field `gddAccrued`
  (`src/farmbench/tools/registry/observability.ts`, ~977), a flowering
  projection explicitly labelled `assumedGddPerDay` /
  `basis: 'fixed mean GDD/day from planting'` / `advisory: true` (~713-722), and
  vernalization progress/satisfied plus a shortfall diagnosis (~1036-1074).
  `src/farmbench/engine/observe-views.ts#vernalizationReadout` (~743-759) is the
  derived readout behind it.
- Today's regional solar radiation is in the `get_observation` weather block
  (`solarMj`, ~2285) together with a signed `solarAnchorGapMj` (~2310); the
  weather forecast tool publishes p10/p50/p90 solar bands
  (`src/farmbench/tools/registry/observe.ts`, ~580/598).
- Base/upper temperatures and the GDD target are readable through
  `get_crop_guide` (`catalog.gdd`, `src/farmbench/tools/registry/observability.ts`,
  ~1791) and per stand in the observation.
- Latitude basis is now the anchor: `DAYLIGHT_LATITUDE_DEG = AMES_ANCHOR.latitudeDeg`
  (`src/farmbench/engine/agronomy.ts`, ~282) - the previous L2 gap is fixed.

## Gaps for an agent

- **Two day-length values disagree inside one payload.** The date block's
  `daylightHours` is correct, while `field.dayLengthHours` comes from
  `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours(clock.day, ...)` -
  a Jan-based declination formula fed crop-year run days. At run day 1 it
  returns 9.0 h while `daylightHoursForRunDay(1)` returns 11.0 h (High, H1).
- `get_climate` returns only the regime, history and catalog definition
  (`src/farmbench/tools/registry/advanced-systems.ts`, ~2881-2908); it publishes
  neither solar radiation nor day length.
- `get_field_status` has no day length, latitude or solar field at all; the
  only day-length readout lives in `get_observation`.
- `photoperiodFactor` and `vernalizationFraction` are computed with winter-wheat
  constants for every stand and carry no response-class or critical-day-length
  label (`observe-views.ts`, ~3356-3364), so a corn stand shows a meaningless
  vernalization fraction of 0 and a winter photoperiod penalty (Medium, M2).

## Verdict

**Exposed but inconsistent** for orientation: GDD progress, base/upper
temperatures and solar radiation are readable, but the day-length figures
conflict and the photoperiod context is crop-agnostic.
