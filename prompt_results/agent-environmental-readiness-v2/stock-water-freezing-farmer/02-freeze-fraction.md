# Stage 2 - Freeze fraction and the cut in drinkable share

How does the agent learn the frozen share, and is the same formula used where it
matters?

## The published model

`livestock-reserves.ts#waterFreezeFraction(tMinC, heated)` (`102-112`):

- heated -> 0
- `tMinC > 0` -> 0
- `tMinC <= -15` -> 1
- `tMinC <= -5` -> 0.75
- otherwise `min(1, max(0, -tMinC / 5) * 0.5 + 0.25)` (0.25 at exactly 0 C,
  0.5 at -2.5 C)

The nightly tick consumes it in
`livestock-tick-helpers.ts#waterAvailabilityForHerd` (`169-231`):
`(1 - freezeFraction) * qualityScore * sizingShare`, and the same share drives
sufficiency, condition drift, production and mortality downstream in
`livestock-tick.ts:1469-1477`.

## What works

- One pure, deterministic curve, shared by the tick, `reserveQualityReport`,
  `paddockWaterShare`, `waterSystemStatus` and `checkStockWater`.
- Heated troughs fully suppress the fraction (`heated` -> 0), and the tick
  preserves frozen or undrinkable water in the reserve while only the usable
  share is consumed (`lat.md/nutrient-herd-detail.md#Reserves and mortality`).

## What is broken

1. **Three different usable-share formulas.**
   - Tick/status gate: `1 - frozen`.
   - `reserveQualityReport` (`livestock-reserves.ts:325`) and
     `paddockWaterShare` (`grazing.ts:496`): `1 - frozen * 0.9` - 10% of the
     water is still "usable" at full freeze, and the report ignores the tested
     `qualityScore`, nitrate and salinity that the tick multiplies in.
   An agent that budgets from the report will overestimate water on a hard
   freeze night. Severity: Medium.
2. **Cliff at exactly 0 C.** At 0 C the curve returns 0.25, so
   `checkStockWater`'s `clear = frozen < 0.25` (`water-operations.ts:562`)
   classifies a 0 C trough as frozen: it posts a frozen notice and charges
   600 cents of ice-breaking at the freezing point. The rotation refusal
   (>= 0.5) crosses at -2.5 C on the same curve. Severity: Low.
3. **The fraction the agent is shown is not the fraction that settles.**
   `checkStockWater` and `waterSystemStatus` use raw `dailyWeather`
   (`water-operations.ts:286-289`, `559-561`), while the tick uses
   regime-aware `weatherForRunDay` (`livestock.ts:400-406`). On a
   regime-shifted day the round and the night disagree. Severity: Medium.

## Fixes

- Export one `usableWaterShare({ tMinC, heated, qualityScore })` from
  `livestock-reserves.ts` and call it from `reserveQualityReport`,
  `paddockWaterShare`, `waterSystemStatus` and `waterAvailabilityForHerd`.
  Keep the 0.9 discount only if it is a documented intake curve, not a second
  truth.
- Make the band continuous at 0 C (`tMinC < 0 ? ... : 0`) and treat
  `frozen <= 0.25` as clear in `checkStockWater`.
- Resolve `tMinC` once per day through `weatherForStateRead`.
