# Stage 3 — Cold index

Is `coldStressIndex` real, does wind-chill have a danger band, and is it wired?

## What works

- **NWS wind-chill formula, in metric.** `coldStressIndex(tempC, windMps)` converts to km/h, returns the air temperature when wind is below the calm threshold (`CALM_WIND_MPS = 1.34`), otherwise `13.12 + 0.6215*T - 11.37*v^0.16 + 0.3965*T*v^0.16` (`src/farmbench/engine/livestock-depth.ts#coldStressIndex`). The calm-day guard is correct and important.
- **Danger band is published.** `COLD_DANGER_WINDCHILL_C = -12` and `stressIsDangerous(index, 'cold')` returns `index <= -12` (`#stressIsDangerous`).
- **It is wired into the live thermal-loss path.** `src/farmbench/engine/livestock-tick.ts` computes `windChillC` from `tMinC` and `runWx.windMs`, sets `coldDanger`, and when `coldDanger && windChillC < tMinC` adds a health penalty `(tMin - windChill) * 0.05 * windCut` and a small mortality increment bounded at 0.01, where `windCut` is shelter relief. The mitigation then runs through `mitigateThermalLoad` (`#livestock-tick.ts`).
- **Consistent between tick and observation:** both use `stressIsDangerous(...,'cold')` on the same wind-chill value.

## What is broken or missing for an AI agent

- **The penalty is applied on every livestock tick, not only Night (corrected in the
  enhancement pass).** `thermalReserveForHerd` has no phase gate (`livestock.ts:406` computes a
  `night` flag; bedding demand is divided by 4 at `:421`), so the wind-chill penalty at
  `livestock-tick.ts:244-252` runs four times per day. Only the `COLD_STRESS_DANGER` notice is
  Night-gated (`:303-315`).
- **The penalty is small and capped.** The added mortality is at most 0.01 and the health penalty is a fraction of the wind-chill gap; a herd in a severe wind-chill event loses little. The danger flag over-promises relative to the consequence.
- **`tMinC` is used for wind-chill but wind is the day's wind,** so the pairing of minimum temperature with daily mean wind can misstate the coldest wind-chilled moment.

## Key references

- `lat.md/livestock-systems.md`, `lat.md/weather.md#Daily weather`
- `src/farmbench/engine/livestock-depth.ts#coldStressIndex`, `#stressIsDangerous`, `#COLD_DANGER_WINDCHILL_C`
- `src/farmbench/engine/livestock-tick.ts` (wind-chill block)
