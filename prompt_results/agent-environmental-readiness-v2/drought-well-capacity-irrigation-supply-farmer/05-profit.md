# Stage 5 — Profit

**Question.** Does a fixed-seed drought year show a real yield and cash penalty versus a
non-drought counterfactual?

## Verdict

**Yes on a whole-field (zoned-off) stand; no yield penalty on the shipped default zoned
layout.** Cash penalty arises from lost yield, not from pumping. Evidence: `runtime-probed`
(seed 13), `source-verified`, `doc-verified`.

## Fixed-seed setup

- Seed **13** naturally rolls the catalog `drought` event on **day 127 evening** in year 0
  (annual probability 0.12 → per-tick 8.755e-5; verified with the same `uniform` /
  `rngPhaseCoordinate` formula the event system uses). Seed 1 has no year-0 drought.
- A 40-acre corn field is planted through the dispatcher at day 115 (`plant_field` →
  `OK`, work order completes and zone stands emerge), then advanced to a flowering stand at
  day 200 with soil water set to 90 mm (wilting point 80, field capacity 200).
- Because a full 1460-phase year costs ~1.5 s/phase in the sandbox, the probe runs the
  real engine tick for a **28-phase (7-day)** flowering window — the same length as the
  `drought` catalog event — and prices the realized stand quality with the real
  `biologicalYield` / `harvestedYield` helpers at the seed's corn price (460 c/bu).

## Result

`probe-profit.seed13.ts` → `probe-profit.seed13.out`:

| Arm | Stand quality | Yield (bu/ac) | Total (bu) | Revenue |
|---|---|---|---|---|
| Whole-field, no drought | 0.58332 | 15.391 | 615.64 | $2,831.95 |
| Whole-field, severity-1 drought | 0.35391 | 9.338 | 373.53 | $1,718.22 |
| Zoned (default), no drought | 0.95081 | 25.088 | 1,003.51 | $4,616.14 |
| Zoned (default), severity-1 drought | 0.95081 | 25.088 | 1,003.51 | $4,616.14 |

- **Whole-field penalty:** quality −0.2294, yield −6.053 bu/ac (−39.3%), cash revenue
  **−$1,113.73** over the 7-day window, with soil water driven from 120.9 mm to the 80 mm
  wilting floor. This is a real yield-and-cash consequence of the drought ET deficit.
- **Valid right vs delivered water:** under the same drought the 1.0 mm pass is refused
  with `WELL_CAPACITY_EXCEEDED` (remaining cap 0.9207 mm) while without the event it is
  accepted (`QUEUED`), so the water-short year is enforced through the public surface.
- **Pumping cash:** the settled 0.5 mm pass is 3 cents with or without the drought, so
  energy is not a meaningful cash penalty (F-02).
- **Default zoned layout:** the drought lowers soil water (99 → 80 mm in an 8-phase arm)
  but the stand quality is identical (0.95081). The yield channel never fires (F-01).

## Root cause of the zoned gap (F-01)

`etWaterQualityFactor` is applied only in the whole-field branch
`if (field.cropStand !== undefined)` (`src/farmbench/engine/agronomy.ts:1897`, call at
`:1979`, folded at `:2044`). With strip zones — the shipped default
(`SPATIAL_DEFAULTS.zonesEnabled = true`, two opening zones per field via
`buildOpeningStripZonesForField`) — stands live in `field.zones[].cropStand` and the
zone quality builder `qualityForZone` (`:2205`) returns
`waterQuality: zoneWfps === undefined ? 1 : waterloggingStressFactor(zoneWfps)` (`:2339-2342`), with no ET-deficit term. The documented live water-stress path
(`lat.md/crops.md#Yield formation and stress`, `WATER_STRESS_KY` /
`etDeficitYieldFactor`) therefore does not reach the default farm.

## How to fix

1. In `qualityForZone` (`src/farmbench/engine/agronomy.ts:2339`), compute the zone's
   ET-deficit factor from `zoneSoil` and the same `localWeather.et0Mm * (droughtForEt ? 1.5 : 1) * cropKc / 4`
   input used at `:1985`, and combine it into `waterQuality` with the existing
   waterlogging factor. Add a paired zoned test (drought vs no-drought quality must differ).
2. Add the drought pumping uplift (F-02) so the drought year also carries a real energy
   cash bill.
3. Publish the whole-field vs zoned yield-path parity in `lat.md/crops.md#Yield formation and stress`.

