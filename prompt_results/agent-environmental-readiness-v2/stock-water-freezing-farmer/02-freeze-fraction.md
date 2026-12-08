# Stage 2 — Freeze fraction

`waterFreezeFraction`, the cut in drinkable share, and how the agent learns it.

## What works

- `waterFreezeFraction` ([[src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction]]) is a single shared model: heated water never freezes; above 0 C nothing freezes; 0 to -5 C ramps from 0.25 to 0.75; at or below -5 C freezes 0.75; at or below -15 C freezes fully. Both the tick and the tools import it, so there is one formula.
- The nightly tick applies the share to intake through `waterAvailabilityForHerd` ([[src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd]]), multiplying by quality and trough sizing, and `updateLivestock` preserves the frozen water in the physical reserve while only the usable share is consumed ([[nutrient-herd-detail#Reserves and mortality]]).
- Below-ice behaviour is documented and conservative: full freeze below -15 C unless heated.

## What is broken or missing

- Two different "usable share" conversions exist. `waterAvailabilityForHerd` uses `1 - freezeFraction`; `reserveQualityReport` uses `1 - freezeFraction * 0.9` and `paddockWaterShare` uses `1 - freezeFraction * 0.9`. At -10 C the tick says 25% drinkable while the reserve report and paddock read say 32.5%. An agent reading the report overestimates drinkable water relative to what the tick will actually consume.
- The fraction is computed from different weather authorities: the tick uses regime-aware `runWx`; `checkStockWater` and `waterSystemStatus` call `dailyWeather` directly ([[src/farmbench/engine/water-operations.ts#waterSystemStatus]]). Under a non-neutral climate regime the tool and the tick disagree.

## How to fix

Export one `drinkableWaterShare(tMinC, heated)` helper from `livestock-reserves.ts` and have the tick, `reserveQualityReport` and `paddockWaterShare` all call it. Route every freeze computation through `weatherForStateRead` with `climate`, `yearIndex` and `day`. See findings F-M1 and F-M2.
