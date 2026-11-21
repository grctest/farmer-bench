# Stage 4 — Feeding and health

## Intended behavior (design docs)

`lat.md/livestock-systems#Nutrition and growth` documents `SPECIES_RATIONS`, `TMR_COMPONENTS`, `evaluateRation`, `rationSwitchPenalty`, `giveColostrum`, and feed/water reserve allocation; `lat.md/nutrient-herd-detail#Reserves and mortality` documents `reserveCoverageDays` and `dailyMortality`. `lat.md/livestock-systems#Disease and health` documents vaccination, treatment and withdrawal; `lat.md/livestock-systems#Preventive herd health` documents `schedule_health_programme`/`run_herd_diagnostic`; `lat.md/livestock-systems#Herd-work days` documents weigh/drench/fridge sessions; `lat.md/livestock-systems#Routine procedures` documents paid, skill-gated husbandry; `lat.md/livestock-systems#Welfare and husbandry` and `lat.md/livestock-systems#Movement, processing, and reportables` cover biosecurity and reportable disease.

## What works now

- Feed and water mutate real reserves. With correct keys (`inventoryLotId`, `quantityKg`, `quantityL`), `manage_livestock action=feed/water` posts inventory changes and updates `herd.feedReserveKg`/`waterReserveL`. The fallback schema exposes those keys (`src/farmbench/tools/input-schema-fallbacks.ts:24-152`); seed-1 probes with `quantityL:2000` returned `OK` and a `waterReserveL:2000` herd.
- Winter stored-forage consumption is integer-quantized: `consumeStoredForage` rounds the want to an integer and subtracts integers (`src/farmbench/engine/livestock-nutrition.ts:657-668`), so no inventory invariant crash (v1 F1 fixed and confirmed by the 365-day probe).
- `mix_tmr` is functional: it requires grain and protein lots, enforces a 40-85% grain share and feeds a 7-day +10% milk top-dress (`src/farmbench/tools/registry/inputs.ts:365-500`).
- `manage_herd_work` is now complete: `schedule` books a priced session, `weigh` updates average weight from a seeded reading, `drench` reuses `drenchEfficacy`/`recordTreatment` with resistance, and **`trim` completes a hoof-trim session** via `runHoofTrimSession` (`src/farmbench/tools/registry/herd-work.ts:45-110`). The probe scheduled and completed a weigh session (`HERDWORK-0-H-002-weigh-0`) successfully. F14 is fixed.
- `schedule_health_programme`, `run_herd_diagnostic` and `get_herd_health_status` are registered and state-gated (`src/farmbench/tools/registry/herd-health.ts:18-104`); they use `kind`/`task` arguments (probe returned `UNKNOWN_TASK` only because I passed `taskId`).
- `FEED_PHASES` is now imported and used by the feed handler (`src/farmbench/tools/livestock/registry-livestock.ts:48,383-386`); F15 fixed.
- `checkRotation`/`grazePaddock` are now called by `src/farmbench/tools/registry/housing.ts:388-397,455-496`, so pasture rotation depletes destination forage and enforces rest/residual limits; F16 fixed.
- Health/withdrawal gates are live on milk collection (`registry-livestock.ts:662-695` uses `checkLivestockSaleAllowed` and `saleGateForHerd`).

## What is broken / missing now

1. **F12 still-open: starvation mortality is disconnected.** `dailyMortality` (`livestock-reserves.ts:176`) is reachable only via `mortalityCheck` (`livestock.ts:141-142`), which `livestock-tick.ts:3-5` labels a superseded stub. The live tick's `mortalityRate` uses baseline `cohortDailyMortalityRate`, thermal, disease and condition terms (`livestock-tick.ts:770-783`), not the reserve-shortfall `dailyMortality`. `rollupCohortHungerThirst` has no callers.
2. **F13 still-open: vaccine fridge is cosmetic.** `vaccineEfficacy` (`herd-work.ts:339`) is read only by `tools/registry/herd-work.ts:121` and `tools/registry/animal-care.ts:258,461` for display; `vaccinateHerd`/`advanceHerdDisease` never multiply coverage by it.
3. **NEW N5 (Medium): health/TMR argument names are undiscoverable.** Health tools read `kind`/`task`; TMR reads `grainLotId`/`grainKg`/`proteinLotId`/`proteinKg`; the advertised descriptions do not name these keys. My probes failed with `UNKNOWN_TASK {kind:''}` and `VALIDATION_ERROR {reason:'mix_tmr needs at least grain and protein lots'}` before guessing correctly.
4. **Herd attrition under full feed (N2).** In the 365-day fed probe, head fell 20 -> 16 by day 31 (the first two days had no hay yet) and 16 -> 10 by day 361 despite hay remaining (~56,000 kg) and daily water. The tick now writes death movements and an `attrition_risk` alert, but the cause is not isolated by this audit (age cap 10,000, disease or aggregate health drift are candidates).
5. **F21 residual:** `replacementRate` (`livestock-genetics.ts:251`) still has no callers; `sizeWater` logic remains duplicated inline in `herdDiscipline` (per v2).

## Exact fixes

- Wire `dailyMortality` into the live tick's `mortalityRate` from `feedSufficiency`/`waterAvailability`, and call `rollupCohortHungerThirst` from `advanceHerdDetail` (F12).
- Multiply vaccine coverage by `vaccineEfficacy(state)` in `vaccinateHerd` (and pass it to `advanceHerdDisease`) so a warm fridge has a real disease consequence (F13).
- Advertise `kind`, `grainLotId`, `grainKg`, `proteinLotId`, `proteinKg` in the schema/descriptions and add aliases (N5).
- Instrument death notices with cause (starvation vs disease vs age) and assert the herd head trajectory in a 365-day regression probe (N2).
- Wire or delete `replacementRate` and share `sizeWater` (F21).
