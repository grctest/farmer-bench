# Stage 6 — Survival accounting

## Intended behavior

`lat.md/livestock#Herds` says `updateLivestock` and `mortalityCheck` run the daily update; `lat.md/nutrient-herd-detail#Reserves and mortality` says `dailyMortality` applies shortage mortality and `reserveCoverageDays` projects cover. `lat.md/livestock-systems` expects neonatal care to change survival to weaning. The intended result: fed, mineral-balanced, copper-safe calves survive to weaning at a higher rate than neglected ones, and weaned head is the economic unit.

## What works now

- Daily mortality is real and settled. `dailyMortality` computes a bounded rate from feed, water, condition, health, thermal, crowding, disease, and coarse age (`src/farmbench/engine/livestock-reserves.ts:176-237`); `mortalityCheck` calls it (`src/farmbench/engine/livestock.ts:141-150`) and the Night tick applies head loss plus death movements (`src/farmbench/engine/livestock-tick.ts:980-992`).
- Herd-health attrition is observable: `buildObservation` raises a high-severity `attrition_risk` alert for a herd with active disease or health below 40 (`src/farmbench/engine/observe.ts:1832-1842`).
- Calving, dystocia loss, and copper deaths all write death/birth movements, so head accounting is internally consistent.

## What is broken or missing now

- **Colostrum is disconnected from mortality (CN-01, Critical).** No mortality input derives from `herd.colostrum`. `calvesFed`/`calvesMissed` have zero consumers outside status reporting (verified by repository-wide search). A fed calf and a missed calf have the same death probability in the same conditions. Probe: matched seed-1 40-ewe runs with and without `give_colostrum` produced the same head trajectory.
- **No neonate-specific mortality or weaned-head state (CN-02, Critical).** `mortalityCheck` does not pass an age class at all (`src/farmbench/engine/livestock.ts:141-149`); `dailyMortality` only has a coarse `age === 'young'` bump (`src/farmbench/engine/livestock-reserves.ts:220-222`), while `ageClassForAge(...) === 'neonate'` exists elsewhere (`src/farmbench/engine/livestock-growth.ts:134`, used at `src/farmbench/engine/livestock-cohorts.ts:637` only for a 0.3 disease factor). Calves are added as undifferentiated `head` at birth and remain generic head; there is no `weanedHead`/`calvesWeaned` field, no weaning transition, and therefore no weaned-head economics to reward.
- **Mineral and dystocia care do not change the survival number either.** Corrected flags only add +0.5 health; a saved dystocia calf only adds 1 head, independent of whether colostrum follows (and assisted births have no reserve — CN-03). Without a neonate survival channel, all three branches of the tech tree are cosmetic with respect to the scored unit.
- **Mismatched "missed" semantics (CN-08, Medium).** `calvesMissed` counts requested-but-unfed calves, not calves actually born and left without colostrum, so it cannot serve as a survival input without the `newborns` field proposed in Stage 1.

## Exact fixes

1. Extend `DailyMortalityInput` in `src/farmbench/engine/livestock-reserves.ts` with `neonatalCover` (0..1) and `ageClass`; make the neonate branch use `ageClassForAge` and apply a colostrum factor (low rate when fed inside the window, elevated when missed). Thread it from `src/farmbench/engine/livestock-tick.ts` (where `herd.colostrum` and `daysSinceBirth` are in scope) through `src/farmbench/engine/livestock.ts#mortalityCheck`.
2. Add `newborns`, `calvesWeaned`, and a weaning age/day to `HerdState` (`src/farmbench/engine/state/types.ts`), settle the transition in `src/farmbench/engine/livestock-tick.ts` using `daysSinceBirth`, and price weaned calves through `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` / `process_livestock`.
3. Derive `neonatalCover` from `calvesFed / max(1, newborns)` and a corrected-mineral flag boolean so colostrum and mineral discipline both reach the survival number.
4. Surface a `neonatal-survival` readout in `get_herd_status` (fed/missed/weaned counts and the current mortality factor) so the agent can tell the intervention worked.
