# Stage 5 — Photoperiod

Does day length actually accelerate or delay flowering transitions for
sensitive crops?

## What is supposed to happen

`lat.md/crops.md` → "Crop development": day length should gate/scale development
for photoperiod-sensitive crops, with a critical day length per crop.

## What the code does

- `src/farmbench/engine/phenology.ts#photoperiodFactor(dayLengthHours, critical, sensitivity)`
  returns `clamp(dayLengthHours / critical, 0, 1 + sensitivity)`.
- It is consumed by `effectiveGddForDay` (`phenology.ts:1064`), which multiplies
  thermal GDD by the day factor (ceiling allowed only when
  `photoperiod.allowCeiling`).
- In `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`, the photoperiod input
  is supplied **only** when `photoperiodResponseClassForStand(stand) === 'long_day'`
  (lines 1143-1177), and only for winter wheat constants
  (`WINTER_WHEAT_CRITICAL_DAY_HOURS = 12`, sensitivity 0.5).

## What works

- For long-day crops, short days do scale development down and long days (with
  a solar input present) can scale up to 1.5×; day length is computed from the
  real calendar.

## Gaps for an AI agent

- **Short-day and day-neutral crops get no photoperiod at all.** The gate is
  `longDay`-only, so `photoperiodFactor` is effectively dead for them. A
  soybean (short-day) agent cannot experience day-length effects even though
  the helper supports a ratio (finding S-02).
- Critical day length and sensitivity are hard-coded to winter-wheat values for
  every long-day crop, rather than read per crop from the catalog.
- The ceiling (factor > 1) is only reachable when a solar input is supplied;
  without one, long days are clamped to 1, so photoperiod can only ever penalize.

## Fix direction

- Apply `photoperiodFactor` for `short_day` with an inverted comparison
  (`critical / dayLength`) and for `neutral` with factor 1 explicitly.
- Read `criticalDayLengthHours` and sensitivity per crop from the catalog.
