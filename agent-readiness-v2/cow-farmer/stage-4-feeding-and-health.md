# Stage 4 — Feeding and health

## Intended behavior (design docs)

`lat.md/livestock-systems.md#Nutrition and growth` documents `SPECIES_RATIONS`, `TMR_COMPONENTS`, `evaluateRation`, `rationSwitchPenalty`, thermal/bunk adjustments and copper withdrawal; `#Disease and health` and `#Preventive herd health` cover vaccination, treatment, withdrawal, `schedule_health_programme` and `run_herd_diagnostic`; `#Routine procedures` and `#Herd-work days` cover hoof trim, weigh/drench and the vaccine fridge. `lat.md/nutrient-herd-detail.md#Reserves and mortality` covers `reserveCoverageDays`, `conditionDrift` and `dailyMortality`. `lat.md/machinery-labor.md#Inputs and upkeep` documents `mix_tmr`.

## What works now

- `manage_livestock { action:'feed' }` (`src/farmbench/tools/livestock/registry-livestock.ts:213-436`) validates the lot, evaluates ration completeness, charges an acidosis hazard on abrupt switches, credits feed after sorting waste, stamps `feedLot`/`phase` and sets a 7-day TMR milk multiplier (`:349-400`). `evaluateRation.outputMultiplier` reaches gain/milk through `herdDiscipline`.
- `manage_livestock { action:'water' }` (`:750+`) reads `quantityL` and a working water system, and the failure now names the self-repair path (`hint: 'manage_livestock with waterAction: "repair" ...'`, `:775`) — v1 F5 hygiene fixed.
- `mix_tmr` creates a `tmr-ration` lot; feeding it to dairy cows lifts yield for 7 days (`registry-livestock.ts:349-351`).
- `schedule_health_programme`, `run_herd_diagnostic` and `get_herd_health_status` are live; seed-1 probe scheduled an `scc` task and ran the paid diagnostic (`result: 0.46`), and the status tool reported the completed task and 100% coverage.
- `vaccinateHerd`, `recordTreatment`, `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `applyRoutineProcedure`, `runWeighSession` and `runDrenchDecision` all mutate real state and gate sales. Weigh sessions default to the species cull weight (`herd-work.ts#runWeighSession`, v1 sheep F3 fix).
- Winter `topUpWinterReserve` now quantizes inventory draws to integers (`livestock-nutrition.ts:636-702`); the full seed-1 season no longer crashes (F1 FIXED).

## What is broken / missing now

1. **Starvation mortality disabled.** `dailyMortality` (`livestock-reserves.ts:176`) is reached only through `mortalityCheck` (`livestock.ts:111-119`), which `livestock-tick.ts:3-5` calls a superseded stub; live mortality is `discipline.mortalityRate/4` (`:285`) with no shortage term. `rollupCohortHungerThirst` (`livestock-cohorts.ts:1285`) has no callers. (F12)
2. **Vaccine fridge is cosmetic.** `vaccineEfficacy` (`herd-work.ts:303`) is read only for display by `tools/registry/herd-work.ts:12,109`; it never weakens `vaccinateHerd`/`advanceHerdDisease` coverage. (F13)
3. **`hoof_trim` herd-work dead end.** Booking succeeds (`HERD_WORK_KINDS.hoof_trim`, `herd-work.ts:17`), but the completion switch (`tools/registry/herd-work.ts:43-116`) has only `schedule`, `weigh`, `drench`, `status`. Probe: `action:'trim'` -> `VALIDATION_ERROR`. (F14)
4. **Cattle ration phases inert.** `FEED_PHASES` (`engine/state/foundation-seams.ts:55-57`) has no importers; the feed tool hardcodes phases and enforces them only for broilers. (F15)
5. **Grazing rotation dead.** `grazing.ts#checkRotation` (`:335`) and `#grazePaddock` (`:209`) have no callers; `tools/registry/housing.ts:362-383` `rotate_pasture` restarts destination `restDays` without depleting its forage. (F16)
6. **Feed/water argument aliases incomplete** (stage 2 residual), and reserve-quality reports are exposed through a depth tool rather than primary observation.
7. **Herd attrition observed** (N2): a fed/watered 20-cow herd fell to 10 head by day 365; root cause not isolated.

## Exact fixes

- Feed `feedSufficiency` into the live tick's mortality rate (`livestock-tick.ts:285`) and call `rollupCohortHungerThirst` from `advanceHerdDetail`.
- Multiply vaccine coverage by `vaccineEfficacy` in `livestock-disease.ts#vaccinateHerd` / `advanceHerdDisease`.
- Add a completion case for `hoof_trim` in `tools/registry/herd-work.ts:43-116` (or remove the paid kind from `HERD_WORK_KINDS`).
- Import `FEED_PHASES` in `registry-livestock.ts#feedLivestock` and add a cattle phase→gain check.
- Call `checkRotation`/`grazePaddock` from `tools/registry/housing.ts#rotatePasture`; add reserve-coverage and feed-shortage alerts to `observe.ts#allAlerts`.
- Add `lot_id`/`quantity` fallbacks for feed/water (see stage 2) and instrument death notices for N2.
