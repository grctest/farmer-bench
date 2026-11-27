# Path 4 — generator outage coupled to the fridge

## Claim under test

Prompt §3.4: generator power state must reach the fridge calculation through `advanceHerdWorkNight`.

## What the code does [SV]

- `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (`:414-435`) calls `powerAvailable(state)` (`:420`). When powered, temperature is `VACCINE_FRIDGE_TARGET_C (4) + round(noise*2)`; when unpowered it is `min(20, current.fridgeTempC + 4)` (`:422-424`).
- An excursion is counted at `temp >= VACCINE_FRIDGE_EXCURSION_C (9)` (`:43`, `:425`) and increments `fridgeExcursions` (`:431`).
- `#advanceHerdWorkNight` (`:438-451`) runs the fridge check when either the seam already exists or power is unavailable; a powered farm with no seam is left untouched, so a never-mustered herd cannot claim a permanently perfect cold chain during an outage.
- Live Night caller: `src/farmbench/engine/labor-system.ts:17,700` (`next = advanceHerdWorkNight(next, clock, seed)`).
- `lat.md/livestock-systems.md#Herd-work days` publishes the 4 °C/night warming, 20 °C cap and 9 °C threshold.

## Observed state changes / rejection codes / score effect

- Repeated outage nights materialise the seam and drive excursions from 0 upward; after 10 excursions efficacy is 0 [RP on the efficacy function, not on the Night pass].
- No caller flag sets fridge temperature; the only inputs are power state, clock and seed.

## Bottom line

**Guarded** (source-verified; the Night pass itself was not runtime-probed).
