# Stage 4 — Breeding and health

The agent manages sow breeding windows and gestation, piglet colostrum, vaccination/treatment with withdrawal, quarantine and reportable disease, and routine castration/tagging. It also uses `manage_herd_work` weigh/drench where relevant. Design intent: reproduction, disease and health gates settle on the same ledger and block unsafe sales (`lat.md/livestock-systems#Livestock systems#Genetics and breeding`, `#Disease and health`, `#Routine procedures`, `#Herd-work days`, `lat.md/compliance-trade#Food safety`).

## Intended behavior

- `BREEDING_WINDOWS.sow` (240-day min age, 114-day gestation) and `advanceHerdGestation` drive reproduction (`src/farmbench/engine/livestock-breeding.ts:37-41`); a `breedingSpeciesFor` resolver maps `swine→sow` (`:271-280`).
- `recordTreatment`/`checkLivestockSaleAllowed` enforce withdrawal on the longest outstanding course (`lat.md/livestock-systems#Disease and health`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`).
- Colostrum must be given within `COLOSTRUM_WINDOW_DAYS` (`lat.md/livestock-systems#Nutrition and growth`, `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`).
- Routine procedures are paid, skill-gated and seeded (`lat.md/livestock-systems#Routine procedures`, `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`).

## What works now (verified seed 1)

- **Withdrawal gating is real and enforced on every sale route.** Probe: after `manage_livestock action=treat ... withdrawalTicks=40`, both `send_to_processing` and `process_livestock` returned `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining: 40` and `blockingTreatmentId`; after advancing 12 days, processing succeeded. `send_to_processing` calls `herdQuarantined` then `checkLivestockSaleAllowed` then `saleGateForHerd` (`src/farmbench/tools/registry/markets.ts:1298-1337`); `process_livestock` does the same (`src/farmbench/tools/registry/animal-care.ts:803-833`). **v1 F7/F8 FIXED.**
- `recordTreatment` persists per-head withdrawal and `withdrawalTicksRemaining`; `giveColostrum` and `schedule_health_programme`/`run_herd_diagnostic` tools are registered.
- `manage_herd_work` (weigh/drench) is registered; weigh sessions now default an unweighed herd to `DEFAULT_CULL_WEIGHT_KG[species]` (`swine: 100`), so a pig cannot invent a giant cull value (`src/farmbench/engine/herd-work.ts:186`, `src/farmbench/engine/livestock-breeding.ts:109-117`). v1 F17 weigh-default finding FIXED.

## What is broken or missing now

- **SP-10 (Low, STILL OPEN) — colostrum is a no-op.** `recordHerdBirth` seeds `reserveL` from an optional argument (`src/farmbench/engine/livestock-nutrition.ts:290-303`), but both live callers invoke it with no reserve: the night tick (`src/farmbench/engine/livestock-tick.ts:918`) and assisted-birth tool (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:698-714`). `giveColostrum` therefore always finds `reserveL = 0` and reports "no colostrum reserve available"; labels are calf/litre-shaped (`COLOSTRUM_WINDOW_DAYS = 1`). v1 F16 confirmed still open.
- **SP-11 (Low, STILL OPEN) — ASF unreachable.** `REPORTABLE_PATHOGENS` lacks `asf` (`src/farmbench/engine/livestock-reportable.ts:15-23`), so reporting an ASF case is rejected; the calibrated `asfSwine` response (`src/farmbench/engine/calibrated-livestock.ts:315`) has no caller, and `HERD_PATHOGENS` has no PRRS/swine flu. v1 F18 confirmed still open.
- **SP-12 (Low, STILL OPEN) — routine procedures ungated for pigs.** `applyRoutineProcedure` checks procedure existence, skill, cash and record cap but no species (`src/farmbench/engine/routine-husbandry.ts:88-105`); `dehorn`, `hoof_trim` and `dental` can be charged to a swine herd. `HEALTH_TASKS.scc` exists (`src/farmbench/engine/herd-health-programme.ts:43-48`) and is not species-restricted. (Note: `hoof_trim` via the herd-work seam is a separate known dead end — bookable but never completed — but that path is cattle/sheep-oriented.)
- **SP-7 / dead-stack (Medium, STILL OPEN) — docs cite helpers the tick does not use.** `lat.md/livestock-systems#Genetics and breeding` names `advanceGestation` (`src/farmbench/engine/livestock-breeding.ts:62-80`, header notes it is superseded); the live path is `advanceHerdGestation`. `allocateSequentialShares`/`rollupCohortHungerThirst` (`src/farmbench/engine/livestock-reserves.ts`) and `feedForGainKg` (`calibrated-livestock.ts:83-89`, re-exported at `livestock.ts:4-9`) have no live caller in the standard tick. v1 F12 confirmed still open.
- **v1 gait note:** the inherited v1 concern that "processing bypasses withdrawal" is FIXED (probe above); the inherited "colostrum no-op" and "ASF unreachable" remain.

## Exact fixes

1. Seed colostrum reserve at birth: call `recordHerdBirth(herd, clock, reserveL)` with a litter-size/species-derived reserve in `livestock-tick.ts:918` and `registry-livestock-husbandry.ts:698`, and parameterize dose/window by species (rename output fields to "neonates").
2. Add `asf` to `REPORTABLE_PATHOGENS` (`livestock-reportable.ts:15`), wire `CALIBRATED_DISEASE_RESPONSE.asfSwine` into the reportable handler, and add PRRS/swine flu to `HERD_PATHOGENS`.
3. Add a species allow-list to `ROUTINE_PROCEDURES`/`applyRoutineProcedure` (castration/tagging allowed for swine; dehorn/hoof-trim/dental gated to appropriate species) and to `HEALTH_TASKS.scc` (dairy only).
4. Wire the calibrated helpers into the live tick or update the `lat.md` source links to the live symbols and delete the dead stack; add a test that the "documented primitive" and the "live path" agree.
