# 03 — Stand kill

## Scope

Does a frost event kill tender stands through a real factor that mutates the
stand, not just a notice?

## What works (`source-verified` + `runtime-probed`)

- `evaluateCropKillGates` (`crop-kill-gates.ts:140`) calls `frostKillGate` →
  `frostKillFactor(minTempC, hardinessC, hardened)` (`timing-curves.ts:251`).
  The factor is a graded ramp that reaches 0 at `hardinessC - 2.2` for
  non-hardened tissue. A 0 factor sets `killCause = 'frost'`.
- `agronomy.ts` (whole-field, `1896-1925`) and the zone path (`2142-2185`) map a
  non-null `killCause` to `stage: 'failed'` with `deathCause` and clamp
  `cumulativeQuality` to ≤ 0.02 (`agronomy.ts:1956-1970`).
- Probe P3: a vegetative corn stand on seed 1 day 20 (`tMinC = -3.2`) is
  `failed` with `deathCause: 'frost'` and `cumulativeQuality: 0.02`.
  `evaluateCropKillGates` directly returns `killCause: 'frost'`.
- The single hardiness authority is `FROST_CROP_HARDINESS_C` (`weather.ts:56`),
  used by both the whole-field and zoned gates. `frostHardinessForCrop` falls
  back to `DEFAULT_FROST_HARDINESS_C = 0` for crops outside the table.
- `FROST_CROP_HARDINESS_C` covers pumpkins, beans, potato, corn incl.
  `corn_early`, sorghum, sugar beet, sunflower, small grains, forages and
  perennial bloom crops.

## What is broken or missing for an AI agent

1. **Frost kill fires on every phase from the daily minimum (FR-01).**
   `agronomy.ts` passes `frostMinC: frostKillMinC` and evaluates the kill gates
   unconditionally (the `phase` argument is used only for flowering heat,
   `crop-kill-gates.ts`). Probe P3 runs all four ticks of day 20: the stand is
   already `failed` at the first tick (morning → afternoon). The frost arm
   resolves only at the night tick (`advanceWaterOpsNight`,
   `water-operations.ts:479`), so on any cold day the stand dies before the arm
   can apply. This defeats the entire protection chain for annual stands.
2. **Soybean falls back to the 0 °C default (FR-02).** `soybean` is not in the
   table; `frostHardinessForCrop('soybean')` = 0, so the kill threshold is 0 °C
   instead of a calibrated tender-row value, and the planting/harvest/protection
   gates skip it.
3. **The frost event is not required for the kill.** `frostKillMinC` is
   `min(localWeather.tMinC, frostFloorC)` only when a `frost` event is active
   (`agronomy-field-weather.ts:147-151`); otherwise it is `localWeather.tMinC`.
   Probe P3 reproduces the kill with and without an active event. That is
   defensible, but it means the `frost` event catalog row is not the kill
   authority and seed 1 year 0 (0 frost events) still has 152 days at or below
   3 °C.

## Docs vs code

`lat.md/crops.md` "Yield and harvest" states frost kills resolve through
`evaluateCropKillGates` with the single `FROST_CROP_HARDINESS_C` table — the
code matches. The docs do not promise a phase restriction, but the
`advanceWaterOpsNight` ordering comment ("an arm works on the same Night it was
bought", `agronomy.ts:1289-1291`) implies the kill is meant to be a night event.

## Verdict

**Pass for state mutation, fail for the loop.** The kill factor is real and
mutates the stand, but it resolves before the night arm.

## Fix (FR-01)

Restrict the frost kill verdict to the night phase in `evaluateCropKillGates`
(`crop-kill-gates.ts:140`), or make `agronomy.ts` pass
`frostMinC: undefined` outside the night phase. Either way the same-night arm
(`advanceWaterOpsNight` called at the top of the night tick) then has a chance
to rescue the stand. Add a regression test that ticks morning → night on a cold
day with an arm and asserts the stand survives.
