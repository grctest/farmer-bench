# Stage 5 — Feed reserves

Cover days and shortage mortality are supposed to decide herd survival. This stage checks which mortality math actually settles and whether the documented helpers are live.

## What works

- **Feed and water reserves really move.** `updateLivestock` debits `feedReserveKg` and `waterReserveL` by `min(reserve, need)` each tick and values the consumed feed proportionally from `feedReserveValueCents` (`src/farmbench/engine/livestock.ts:199-225,238-246`). The live tick supplies effective feed need from the baseline ration, winter stored ration (`livestock-tick.ts:598-630`) and any grazed forage (`livestock-tick.ts:539-570`), then subtracts grazed kg at `livestock-tick.ts:797-800`.
- **Shortfall mortality is real and settles head count.** `starved = feedReserve < feedNeeded || waterReserve < waterNeeded` and `effectiveMortalityRate = update.mortalityRate + (1-feedSufficiency)*0.02 + (1-waterSufficiency)*0.035`, then `head = max(0, group.head - mortality)` (`livestock.ts:226-237`). The tick adds night-only components (thermal, disease, mastitis, condition, grazing, overstock, deficiency, neonatal, hazard, cohort rate) at `livestock-tick.ts:803-819`. This is genuine state mutation, not a notice.
- **Body-condition drift is live.** `conditionDrift` is called from `updateLivestock` (`livestock.ts:250-255`) and debits condition/health on feed or water shortfall (`src/farmbench/engine/livestock-reserves.ts:130-182`). [[lat.md/nutrient-herd-detail#Reserves and mortality]]
- **Reserve quality/cover reporting is reachable.** `manage_livestock_depth action=reserves` calls `reserveQualityReport` and returns `feedDaysRemaining`, `waterDaysRemaining`, quality shares and alerts (`src/farmbench/tools/livestock/registry-livestock-depth.ts:151-176`; helper at `livestock-reserves.ts:289-342`). `manage_livestock action=feed`/`water` are real enabling tools (`src/farmbench/tools/livestock/registry-livestock.ts:148`).
- **Winter stored-ration top-up is real.** Outside the growing season, `winterRationForHousing` computes hay/silage needs (`grazing.ts:433-460`) and `topUpWinterReserve` debits inventory into `feedReserveKg`/`feedReserveValueCents` (`livestock-tick.ts:614-630,784-786`).

## What is broken or missing for an agent

- **The documented mortality helper is not the live path.** `dailyMortality` (`livestock-reserves.ts:188-263`) — the one [[lat.md/nutrient-herd-detail#Reserves and mortality]] names as applying shortage mortality — is called only by `mortalityCheck` (`src/farmbench/engine/livestock.ts:140-150`), and the tick file's own banner declares `mortalityCheck`/`updateLivestockExtended` "superseded stubs" (`livestock-tick.ts:2-5`). Live mortality comes from the inline arithmetic in `updateLivestock` (`livestock.ts:226-237`), which uses slightly different coefficients. The docs and the running physics disagree; a counterfactual test against `dailyMortality` would not describe the season.
- **Cover days are drought-blind and only available on demand.** `reserveQualityReport` is fed the base `daily_water_l_per_head` (`registry-livestock-depth.ts:172`), not the 1.5× drought demand from `livestock-tick.ts:802`. It is not projected into `buildObservation` at all (stage 1, F-06). The agent has no continuous cover-days view across the drought window.
- **Feed cannot come from withering pasture.** Because the field-level grazing path is unreachable (`pastureAcres` never set, stage 4), `pastureFeedKgPerHead` is always 0 (`livestock-tick.ts:539-557`), so a drought that withers pasture cannot tighten feed supply. The only feed-side drought lever in the whole engine is crop ET in `agronomy.ts`, which is outside this persona.
- **The mortality rate is a deterministic rate, not a seeded draw.** `Math.floor`/`Math.ceil(head * rate)` (`livestock.ts:234-237`, `dailyMortality` head loss at `livestock-reserves.ts:253-261`) removes animals deterministically; there is no `rng` stream for survival. "Mortality settlement" is real but mechanical and fully predictable to an agent that reads reserves.

## Fix

Route production through a single mortality function: have `updateLivestock` call `dailyMortality` (or delete `dailyMortality`/`mortalityCheck` and update `nutrient-herd-detail.md` to name the inline path), so docs and physics match. Feed the drought-adjusted per-head water demand into `reserveQualityReport` and surface its cover days in `buildObservation` with an enabling tool. Once stage 4 is fixed, re-check that `pastureFeedKgPerHead` actually reduces feed need and that drought-driven withering raises shortfall mortality. Add a seeded counterfactual asserting higher head loss in a drought arm with unchanged reserves.

See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-02, F-05, F-06.
