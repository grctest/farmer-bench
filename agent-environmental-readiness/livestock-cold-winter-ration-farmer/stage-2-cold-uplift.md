# Stage 2 — Cold uplift

The pivotal demand mechanic: does freezing weather raise each species' ration requirement, and does that extra demand actually consume stored feed? **Yes for demand and consumption; no for the wind-chill danger signal.** The 12%/20% uplifts are live in the nightly tick and are backed by real inventory debits, but the helper that would tell the agent the resulting danger is dead code.

## What works

- The constants are real and correctly scoped: `RUMINANT_COLD_UPLIFT = 0.12` for ruminants and `MONOGASTRIC_COLD_UPLIFT = 0.2` for poultry/pigs below 0 °C (`src/farmbench/engine/grazing.ts:92-95`), annotated as provisional calibrated midpoint bands. [[lat.md/livestock-systems#Nutrition and growth]]
- `winterRationForHousing` applies the uplift to **both** hay and silage kilograms when `tMinC < 0` (`grazing.ts:433-475`, specifically `:449-464`): `hayKgPerHeadDay` and `silageKgPerHeadDay` are multiplied by `1 + uplift`, with an optional (but unsupplied — see stage 3) silage-quality adjustment. Winter is keyed to `isPastureGrowingSeason` (`grazing.ts:125-136`), so it is active roughly Nov–Feb.
- The live Night path consumes it. `advanceHerdForTick` computes `winterActive` from the crop-year day and calls `winterRationForHousing` with `housing: ranging ? 'range' : 'confined'` and the real `tMinC` (`src/farmbench/engine/livestock-tick.ts:600-620`). For ruminants with a stored ration it sets `feedNeedPerHead = storedPerHeadDay / 4` (`:621-624`); when the herd reserve is short, `topUpWinterReserve` moves real hay/silage kilograms **and value** out of `state.inventory` into `feedReserveKg`/`feedReserveValueCents` (`:625-639`, helper at `src/farmbench/engine/livestock-nutrition.ts:744-767`).
- For species without a stored hay/silage ration (layers, broilers, swine), the tick falls back to `baselineNeedPerHead * (1 + uplift)` when `tMinC < 0` (`livestock-tick.ts:640-650`). So every species gets a cold demand raise.
- The raised need is settled: `updateLivestock` consumes `min(feedReserveKg, feedNeeded)` from the reserve, computes `feedSufficiency`, and applies shortfall mortality of `0.02` per unit feed gap plus `0.035` per unit water gap (`src/farmbench/engine/livestock.ts:205-237`). Body condition drifts down with feed/water shortfall and thermal load through the live `conditionDrift` call (`livestock.ts:251-260`, helper `livestock-reserves.ts:130-182`). [[lat.md/nutrient-herd-detail#Reserves and mortality]]
- Frozen water is a real second demand channel: `waterAvailability = (1 - waterFreezeFraction(tMinC, heated)) * qualityScore` (`livestock-tick.ts:711-713`), and the agent can install a trough heater via `manage_water_ops action=heater` (`src/farmbench/tools/registry/water-operations.ts:73-83`) which sets `heated` and makes `waterFreezeFraction` return 0 (`livestock-reserves.ts:93-104`). The nightly tick writes `waterQuality.frozenFraction` back to state (`livestock-tick.ts:179-190`).
- A `THERMAL_SHELTERED` notice is posted when a built shelter measurably cuts the load (`livestock-tick.ts:169-178`).

## What is broken or missing for an AI agent

- **The "danger" half of stage 2 is dead.** `coldStressIndex(tempC, windMps)` and `stressIsDangerous(index, 'cold')` (`src/farmbench/engine/livestock-depth.ts:247-259`) are re-exported from `src/farmbench/engine/livestock.ts:604-618` but have **no production caller anywhere in `src/`** (only their definitions and the re-export). The uplift raises demand; nothing computes a dangerous-cold index from it. See [stage 5](stage-5-wind-chill-danger.md).
- **No agent tool exposes the uplift as a planning number.** An agent cannot ask "what will my hay need be at −10 °C?" through a tool: `winterRationForHousing` is called internally only (`livestock-tick.ts:615`, `livestock-nutrition.ts:39-44` for the forage-cover budget). There is no `get_winter_ration` read, and the `manage_livestock` description (`src/farmbench/tools/livestock/livestock.ts:16-20`) does not mention ration components alongside winter.
- **Feeding is caller-quantity driven, not uplift driven.** `feedLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:264-...`) requires an explicit `quantityKg`; it does not derive the winter requirement. `quantityKg` is validated as a safe integer (`:304-313`), so fractional top-ups the agent computes may be rejected.
- **`silageQuality` is never supplied** to `winterRationForHousing` by either production caller, so poor-silage extra demand is inert (detail in [stage 3](stage-3-winter-ration-and-housing.md)).

## How to fix

1. Wire the danger helpers into the live tick: after computing `tMinC` and `runWx.windMs`, call `coldStressIndex(tMinC, runWx.windMs)` and `stressIsDangerous(..., 'cold')`; emit a `COLD_STRESS_DANGER` notice and an `Observation` alert with `requires: 'manage_livestock action=feed'`. Fix their math first (stage 5).
2. Add a read-only `get_winter_ration` (or extend `manage_livestock action=reserves`) that calls `winterRationForHousing` with state-derived `tMinC`, `silageQuality` and housing and returns the exact hay/silage/bedding kilograms per head the agent should move.
3. Allow `feedLivestock` to accept a `derive: true` mode that computes `quantityKg` from the winter ration for the herd's head count, and relax the safe-integer requirement to a bounded 2-decimal kilogram quantity.

## Evidence

Source-verified caller traces: `grazing.ts:92-95,125-136,433-475`; `livestock-tick.ts:600-650,711-713,169-190`; `livestock-nutrition.ts:38-47,744-767`; `livestock.ts:205-283`; `livestock-reserves.ts:93-104,130-182`; `livestock-depth.ts:247-259`; `livestock.ts:604-618`; `tools/livestock/registry-livestock.ts:264-313`; `tools/livestock/livestock.ts:8-54`; `tools/registry/water-operations.ts:58-83`. Runtime probe unavailable (environment EIO), see folder README.
