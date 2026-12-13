# Stage 5 - Rotation

`checkRotation`, `paddockWaterShare`, and whether frozen paddocks actually get
rested.

## What works

- `checkRotation` (`grazing.ts:449-486`) refuses a fence-down paddock, refuses
  when `waterFreezeFraction(tMinC, paddock.waterHeated) >= 0.5`, and refuses a
  paddock short of the 21-day rest (`PADDOCK_REST_DAYS_REQUIRED`).
- The paddock heater is a real, priced mutation:
  `invokeHeatPaddockWater` charges 2,500 cents to utilities and sets
  `paddock.waterHeated` (`housing.ts:972-1029`), and both `check_rotation` and
  the grazing tools report `drinkableWaterShare` from
  `paddockWaterShare` (`housing.ts:817-844`, `890-923`).
- The gate uses state-derived weather (`paddockTMinC`,
  `housing.ts:73-87`) instead of a caller temperature; a caller `tMinC` is
  echoed in `ignoredArgs`.

## What is broken or missing

1. **Frozen-water and rest refusals are unregistered result codes.**
   `GRAZING_ERRORS` defines `FENCE_DOWN`, `WATER_FROZEN` and
   `PASTURE_REST_REQUIRED` (`grazing.ts:63-67`), but `tool-codes.ts` registers
   only `FENCE_DOWN` (`tool-codes.ts:513`). The dispatcher turns any
   unregistered handler code into `HARNESS_ERROR` with `harness: true`
   (`runner/dispatcher.ts:1488-1508`), and `requireToolResultCode` throws on
   the same code (`tool-codes.ts:884-889`). A normal "too soon" or "water
   frozen" refusal is scored as a programming fault, and repeats can lock the
   call through the failure counter. Severity: High.
2. **Weather-unavailable fallback is a warm day.** `paddockTMinC` ends in
   `?? 10` (`housing.ts:85`), which silently disables the frozen-water refusal
   when the weather read is unavailable; the agent cannot correct it because a
   caller `tMinC` is ignored. Severity: Low.
3. **Rotation heat does not protect the herd.** The gate treats a heated
   paddock as thawed, but the herd tick ignores `paddock.waterHeated`
   (`livestock-tick.ts:816`), so the herd can be rotated onto a "drinkable"
   paddock and still lose water availability and condition overnight.
   Severity: High (same authority split as stage 4).
4. **The refusal threshold is undocumented at the tool surface.** The gate
   blocks at >= 0.5 (about -2.5 C) while the tick already cuts availability
   from 0 C, so the tool allows a rotation that the tick will penalize.

## Fixes

- Register all `GRAZING_ERRORS` in `TOOL_RESULT_CODES` and
  `DOMAIN_REJECTION_CODES`, and attach `enablingTool` (`manage_water_ops` for
  frozen water, `end_phase`/rest for the rest gate) in the housing handler.
- Fail closed with an explicit `WEATHER_UNAVAILABLE` code instead of 10 C.
- Feed the same heating authority into the tick (see stage 4), and publish the
  refusal threshold in `check_rotation` data.
