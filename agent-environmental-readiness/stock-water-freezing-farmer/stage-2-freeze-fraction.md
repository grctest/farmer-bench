# Stage 2 — Freeze fraction

The pivotal quantity is `waterFreezeFraction`: does a hard freeze actually cut the drinkable share, and can the agent learn that share before losses? **Yes on physics, no on foresight and calibration.** The curve is live in five production paths, but its breakpoints are provisional constants and no alert projects the next night's temperature into a frozen share.

## What works

- `waterFreezeFraction(tMinC, heated)` (`src/farmbench/engine/livestock-reserves.ts:94-104`) is a real, deterministic curve: `heated === true` or `tMinC > 0` → 0; `tMinC <= -15` → 1; `tMinC <= -5` → 0.75; otherwise `min(1, max(0,-tMinC/5)*0.5 + 0.25)` (0.25 at 0 °C). It is used in production by the nightly tick twice (`src/farmbench/engine/livestock-tick.ts:185-188,711-713`), `checkStockWater` (`src/farmbench/engine/water-operations.ts:260-269`), `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:226`), the water test/fill handlers (`src/farmbench/tools/livestock/registry-livestock.ts:934,1142-1146`), the husbandry notice (`src/farmbench/engine/livestock-husbandry.ts:264`), and grazing/winter-ration logic (`src/farmbench/engine/grazing.ts:356,382,445`). [[lat.md/nutrient-herd-detail#Reserves and mortality]]
- The nightly tick persists the result onto the herd: `thermalReserveForHerd` writes `waterQuality.frozenFraction` (`livestock-tick.ts:179-190`), and that retained quality is spread into the updated herd at `:999`. The value is not a transient local.
- Frozen share is a *consequence* of seeded weather: both the tick and the water tools source `tMinC` from `dailyWeather(seed, day)` (`livestock-tick.ts:156-158`; `registry-livestock.ts:925-928`; `foundation.ts:218-225`), so different fixed seeds produce different freeze exposure. [[lat.md/weather#Daily weather]]
- `checkStockWater` records the frozen share and a `clear = frozen < 0.25` flag on a bounded `troughChecks` list (`water-operations.ts:263-275`), which is readable through `manage_water_ops status` (`registry/water-operations.ts:136-163`).

## What is broken or missing for an AI agent

- **Uncalibrated breakpoints.** The 0/−5/−15 °C stops and 0.25/0.75/1 fractions are hard-coded and explicitly declared provisional (`livestock-reserves.ts:5-8`); `calibrated-livestock.ts` has a calibrated early-freeze *weather event* band but no water-freeze curve. There is no published band an agent can trust for reserve planning, and no calibration gate covers it. [[lat.md/validity#Calibration and performance]]
- **The share is not forecast.** `get_weather_forecast` returns forecast temperature intervals but no drinkable-share projection; `buildObservation` has no freeze-forecast alert source (`observe.ts:930-969`). The agent only learns the share on the night it is applied (via the persisted `frozenFraction`) or after paying for a `checkStockWater` call.
- **The documented check is manual and bounded.** `checkStockWater` must be called per herd per day; `troughChecks` is sliced to the last 24 records (`water-operations.ts:275`), so a season-long frozen-day history is unavailable.
- **Conflicting heater inputs produce different shares.** `checkStockWater` feeds `heated` from `waterOps.heatedTroughs` (`:261-262`), while the tick feeds `heated` from `herd.waterQuality.heated` (`livestock-tick.ts:712`). The same herd can be recorded "clear" by the water tool and lose 75% of drinkable water in the tick. [[lat.md/land-water#Water operations]]

## How to fix

- Introduce one `effectiveHeaterForHerd(state, herdId)` helper returning `herd.waterQuality.heated || waterOps.heatedTroughs.includes(herdId)`, and call it from both `checkStockWater` and the tick (threading state through `LivestockHerdTickContext` preserves the acyclic import rule in [[lat.md/design-decisions#Cycle-free module graph]]).
- Calibrate and publish the freeze curve: move breakpoints into `calibrated-livestock.ts` with a source band, add a `CALIBRATION_BANDS` entry, and assert it in `scripts/calibration-report.ts`.
- Add `frozenShareForecast` to each herd's observation with the next-day `tMinC` and an `enablingTool`, so the agent can decide before Night.

## Evidence

Source-verified: `livestock-reserves.ts:5-8,94-104`; `livestock-tick.ts:156-158,179-190,711-713,999`; `water-operations.ts:260-275`; `foundation.ts:218-226`; `registry-livestock.ts:925-934`; `livestock-husbandry.ts:264`; `grazing.ts:356,382,445`; `observe.ts:930-969`. Runtime probe unavailable (environment EIO), see folder README.
