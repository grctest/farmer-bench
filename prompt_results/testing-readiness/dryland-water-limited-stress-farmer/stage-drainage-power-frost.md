# Stage: drainage, utilities, frost and winterisation

Docs: `lat.md/land-water.md` (Drainage; Farm utilities; Irrigation hazards and
frost; Water operations), `lat.md/weather.md` (Field weather), `lat.md/crops.md`
(Orchard and perennial husbandry).

## Drainage

- `installTile` (`src/farmbench/engine/tile-drainage.ts:161-168`) validates the
  system and asserts the field record; `install_tile`
  (`src/farmbench/tools/registry/field-work.ts:1381-1470`) charges catalog cost,
  refuses a tiled field and frozen ground, and echoes caller geometry keys in
  `ignoredArgs`.
- `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185-203`) multiplies
  design coefficient by tile condition, blowout (0.15), blocked outlet (0.25),
  controlled-outlet retention and failed-asset service factor, never above
  design.
- `infrastructureBlocksField` (`src/farmbench/engine/infrastructure-assets.ts:1249-1259`)
  blocks only failed access/drainage asset kinds; a farm-wide asset
  (`fieldId === undefined`) blocks every field by design.
- Tile blowout is rolled on the weather stream in
  `agronomy-field-weather.ts` and queues a `repair_tile` work order.

## Power and utilities

`powerAvailable` (`src/farmbench/engine/power-system.ts`) treats grid supply or
an auto-transfer generator with fuel as available; outage notices are stamped
`OUTAGE-FUEL-EXHAUSTED-<year>-<day>` (`:413-417`) and export settlement is
once-keyed per year and credit sequence (`:620-756`). Power state is year-aware.

## Frost

- `frostPlantingGate` (`water-rights.ts:1260-1312`) gates seven tender crops on
  forecast frost and requires an explicit override; the planting tool calls it
  (`tools/registry-work-order-planting.ts:137`).
- `frostProtectionEligibility` (`water-rights.ts:1346-1362`) refuses a non-tender
  or frost-free arm, with a 3 °C buffer.
- `frostProtectionOutcome` (`:1365-1378`) caps survival at 0.85 (0.7 when the
  forecast is above 0) at a flat 18,000 cents.
- `armFrostProtection` (`water-operations.ts:344-436`) books an Evening arm with a
  target day, a per-night cap of the pending arms, and a duplicate guard.
- `advanceWaterOpsNight` (`:439-512`) resolves due arms, computes the outcome from
  `dailyWeather(seed, targetDay)` (`:460-461`), stamps
  `frostGuardOrdinal = now` and keeps a stronger previous guard.
- `frostGuardActiveOn` (`water-rights.ts:2047-2056`) accepts only a guard stamped
  on the **previous** crop day, and agronomy applies the frost buffer only for
  `guardedLastNight` (`src/farmbench/engine/agronomy.ts:1819-1826`).

## Winterisation and bursts

`winterisationStatus` (`water-rights.ts:991-1005`) is per crop year (the crop
year ends in February, so the stamp covers one freeze season). `burstPipeOutcome`
(`:1021-1040`) charges 65,000 cents for an overdue, unwinterised system in a cold
snap, stamps `burstUntilDay = absoluteDay + 21`, and irrigation is blocked until
that absolute day (`applyBurstFromField`, `:1113-1146`) or a paid repair clears
the stamp. The Night check dedupes by `NOTICE-BURST-PIPE-<field>-<yearIndex>`
(`agronomy-field-weather.ts:273-301`).

## Weaknesses found

- **Frost protection is resolved on different weather than frost kill.**
  `advanceWaterOpsNight` uses raw `dailyWeather(seed, day)` with no climate
  regime and no field microclimate, while crop frost kill uses the regime-aware
  field weather with frost-pocket offset. See DWL-02.
- **Arming is not eligibility-gated.** `armFrostProtection` charges 18,000 cents
  for any field/crop; a non-tender crop's arm is then silently discarded at Night
  (`water-operations.ts:464-472`). See DWL-04.
- **The guard helps one night late.** Agronomy runs before the water-ops Night
  pass in canonical order, and accepts only a previous-night guard, so an arm
  resolved at night D protects night D+1 rather than the night it targeted. See
  DWL-05.
- **A burst can be charged twice across a year boundary.** The notice key is
  per field-year, but the 21-day stamp can still be live at the next year's
  cold snap, and the Night check never consults `burstActive` before charging
  again. See DWL-08.
