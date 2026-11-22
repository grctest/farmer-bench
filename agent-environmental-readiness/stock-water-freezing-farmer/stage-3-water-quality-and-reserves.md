# Stage 3 — Water quality and reserves

Reserve quality and mortality are the part of the loop that genuinely settles: frozen water cuts usable litres, cuts sufficiency and condition, and raises thirst mortality through the same curve the docs describe. The gaps are observability of per-head thirst in a standard run and a flat free water recharge that weakens reserve planning.

## What works

- `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts:289-342`) computes `frozenWaterFraction`, `waterQuality = 1 - frozen*0.9`, `usableWaterL`, `waterDaysRemaining`, and alerts `water frozen` / `water under one day` (`:323-331`). It has two production callers: `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:180-190`) and the livestock-depth reserve-quality action (`src/farmbench/tools/livestock/registry-livestock-depth.ts:166-175`), so the report reaches the agent through read tools. [[lat.md/nutrient-herd-detail#Reserves and mortality]]
- Freeze reaches real settlement. `thermalReserveForHerd` derives `waterAvailability = (1 - waterFreezeFraction(tMinC, herd.waterQuality?.heated ?? false)) * qualityScore` (`src/farmbench/engine/livestock-tick.ts:711-713`) and passes it to `updateLivestock` (`:819-821`). `updateLivestock` computes `usableWaterReserveL = waterReserveL * waterAvailability` and `waterSufficiency` (`src/farmbench/engine/livestock.ts:205-222`), adds `(1 - waterSufficiency) * 0.035` to mortality (`:228-237`), and drives `conditionDrift` (`:252-260`). A −10 °C night on an unheated herd therefore really reduces head, output and condition. [[lat.md/livestock-systems#Nutrition and growth]]
- Thirst mechanics are modeled in depth: `thirstTierForShare` (`livestock-reserves.ts:375-382`), `allocateSequentialShares` (`:458-477`) and `rollupCohortsHungerThirst` (`:598-629`) roll per-head thirst to `thirstyHeads`/`worstThirst`, and `cohortHealth` (`src/farmbench/engine/livestock-cohorts.ts:414`) feeds the realism detail tick (`src/farmbench/engine/livestock-detail-tick.ts:423`). [[lat.md/livestock-systems#Housing and grazing]]
- Winter ration automatically raises stored feed demand below 0 °C via `winterRationForHousing` (`src/farmbench/engine/grazing.ts:433-473`, called at `livestock-tick.ts:615-651`), so the herd burns hay/silage when pasture stops.

## What is broken or missing for an AI agent

- **Thirst tiers never reach a standard-run observation.** `rollupCohortsHungerThirst` is called only from `cohortHealth` in the cohort/individual detail path (`livestock-cohorts.ts:1395`, `livestock-detail-tick.ts:423`); the standard nightly tick and `buildObservation`'s `herds` view (`observe.ts:708-719`) expose no `thirstTier`, `thirstyHeads` or `worstThirst`. The agent sees a mortality result, not the leading indicator.
- **Flat free water recharge.** `updateLivestock` adds a constant `+30` litres per herd *per tick* (`src/farmbench/engine/livestock.ts:122`, 120 L/herd/day at 4 phases), independent of head count, housing, well capacity, or price. Opening herds start at `waterReserveL: 0` (`src/farmbench/engine/scenario.ts:112-121`), so the first tick silently tops them up. Small herds can be carried by this unpriced baseline instead of reserve planning.
- **The reserve report is a projection, not a settlement record.** Both callers pass a caller-supplied `tMinC`/`heatedWater`; `manage_livestock_depth` defaults `tMinC` to 10 when absent (`registry-livestock.ts:155-163`), so a default-argument call reports a fully drinkable supply on a hard-freeze day.
- **`dailyMortality` is only partly wired.** The documented shortage mortality helper is reached through the binary `mortalityCheck` (`src/farmbench/engine/livestock.ts:141-150`, `feedSufficiency = waterReserveL > 0 ? 1 : 0`), while the tick's graded water-sufficiency mortality is computed inline at `livestock.ts:228-237`; two different mortality shapes coexist for the same "water" cause.

## How to fix

- Compute the standard-path thirst rollup from the tick's `waterSufficiency` and publish `thirstyHeads`, `worstThirst`, `usableWaterL` and `waterDaysRemaining` in the `herds` observation (`observe.ts:708-719`) with an `enablingTool` naming `manage_livestock mode=fill|thaw`.
- Replace the `+30` recharge with a priced source-derived flow (well capacity from `src/farmbench/catalog/water.ts#selectWaterSource`), or remove it and require an explicit fill action; add a seeded test that an unwatered herd reaches parched tiers.
- Make `get_herd_status` and the depth action consume the nightly persisted `frozenFraction` (`livestock-tick.ts:185,999`) instead of recomputing from optional caller arguments, and delete the binary `mortalityCheck` path or route it through the same graded helper.

## Evidence

Source-verified: `livestock-reserves.ts:289-342,375-382,458-477,598-629`; `livestock-tick.ts:615-651,711-713,819-821,999`; `livestock.ts:122,141-150,205-260`; `foundation.ts:180-190`; `registry-livestock-depth.ts:166-175`; `registry-livestock.ts:155-163`; `livestock-cohorts.ts:414,1395`; `livestock-detail-tick.ts:423`; `scenario.ts:112-121`. Runtime probe unavailable (environment EIO), see folder README.
