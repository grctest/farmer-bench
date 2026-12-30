# 04 — Harvest-grade gate

## Scope

Does frost before harvest downgrade grade and price through a real gate at
settlement?

## What works (`runtime-probed`)

- `harvestFrostOutcome` (`harvest-gates.ts:151`) resolves the seeded forecast
  (`dailyWeather(seed, state.clock.day).tMinC`; sugar beet uses the horizon
  forecast) through the canonical `frostHarvestGate` (`weather.ts:1546`), adding
  `frostBufferC(field)`.
- Both harvest creation paths call it: `createHarvestWorkOrder`
  (`registry-work-order-harvest.ts:432`) and the zoned path
  (`registry-work-order-harvest.ts:750`). Without an override they return
  `FROST_RISK`; with `frostOverride: true` they accept and stamp
  `effectData.frostQualityRisk` (`0.15` mild, `0.4` severe).
- Probe P6 (seed 1, day 20, mature corn):
  - `harvest_field { fieldId:'F-001' }` → `FROST_RISK`, `qualityRisk: 0.4`,
    `requiresOverride: true`.
  - `harvest_field { ..., frostOverride:true }` → `OK`, work order
    `WO-001` with `effectData: { frostQualityRisk: 0.4, frostOverride: true }`.
- At settlement `crop-completion-harvest.ts:1385-1389` reads
  `effectData.frostQualityRisk` (clamped to 0.5) and sets
  `frostFactor = 1 - risk`, which is multiplied into `settledValueFactor`
  (`:1459`) → `valueCentsPerUnit` (price). The standing crop's
  `gradedFrostFactor` also feeds `cumulativeQuality` and therefore grade.
- The perennial-block harvest path now routes through
  `frostHarvestGateForField` (`registry/perennial-blocks.ts:408`, P8/source).

## What is broken or missing for an AI agent

1. **Risk is a price factor, not a grade-band rewrite.** The harvest gate does
   not push the lot into a lower named grade; it multiplies `valueCentsPerUnit`
   by `1 - qualityRisk`. Grade changes only indirectly through cumulative
   quality. An agent expecting a grade downgrade (e.g. "US No. 2") will not see
   it.
2. **Stamped at booking, never re-checked at settlement (FR-05).**
   `crop-completion-harvest.ts:1385` reads only the stored
   `effectData.frostQualityRisk`. A work order booked on a warm day and
   completed after a frost night (machine/crew delay, wet field) pays no frost
   factor. Fix: re-run `harvestFrostOutcome` at completion against the
   completion day's forecast and take the max risk.
3. **Regional weather only (FR-04).** `harvestFrostOutcome` uses
   `dailyWeather`, not `weatherForField`, so a field frost pocket (down to
   -5.5 °C) is invisible to the harvest gate.
4. **Soybean bypasses the gate (FR-02).** `frostHarvestGate` returns ungated for
   `soybean` because it is absent from `FROST_CROP_HARDINESS_C` (P9).
5. **Only `dailyWeather` at the booking day.** A crop whose harvest runs past a
   multi-day forecast peak is gated on today's minimum only (sugar beet is the
   documented exception with `forwardHarvestForecastMinC`) — the window horizon
   is not applied to other crops.

## Docs vs code

`lat.md/crops.md` "Yield and harvest" and `lat.md/weather.md` "Field weather"
document `frostHarvestGate` as the gate. The code matches and the
`assertFrostHarvestGateParity` pin still holds.

## Verdict

**Partial.** The gate blocks, conditions and settles a real price haircut; it is
not a grade-band gate, is booking-time only, and ignores field microclimate and
soybean.
