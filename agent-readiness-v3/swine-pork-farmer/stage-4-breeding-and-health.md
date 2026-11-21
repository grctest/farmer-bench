# Stage 4 — Breeding and health

## Intended behavior

Breeding windows and gestation should drive replacement sows; piglet colostrum should be real; vaccination/treatment should enforce withdrawal; quarantine and reportable disease should block movement; routine castration/tagging should be paid, skill-gated, and species-appropriate; `manage_herd_work` weigh/drench should mutate real state. `lat.md/livestock-systems#Genetics and breeding`, `#Disease and health`, `#Routine procedures`, `#Preventive herd health`, `#Herd-work days`, and `#Species-specific husbandry`; `lat.md/nutrient-herd-detail#Body condition and hazards`; `lat.md/compliance-trade#Food safety`.

## What works now

- **Gestation and breeding are live.** `advanceGestation` is a real single due-date authority (`src/farmbench/engine/livestock-breeding.ts:57, 225-267`), resolving sows through `herdBreedingSpecies` (`:271-282`, maps `swine → sow`) and `BREEDING_WINDOWS.sow = { minAgeDays: 240, ... gestationDays: 114 }` (`:36`). `manage_herd_work` (`src/farmbench/tools/registry/herd-work.ts:29`) exposes weigh/drench sessions; herd-work weigh defaults to the species baseline rather than inventing a heavy animal (v1 F17 weigh fix).
- **Colostrum is no longer a no-op (SP-10 FIXED).** `recordHerdBirth` seeds a reserve from litter size in the nightly tick (`src/farmbench/engine/livestock-tick.ts:994-998`, `COLOSTRUM_LITRES_PER_CALF = 2`) and in both manual birth handlers (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:708, 1344-1352`). `giveColostrum` can now draw a real reserve (`src/farmbench/engine/livestock-nutrition.ts:327-389`).
- **Withdrawal and movement safety are enforced.** `process_livestock` checks `saleGateForHerd`, `herdQuarantined`, and `checkLivestockSaleAllowed` (`src/farmbench/tools/registry/animal-care.ts:826-856`); `send_to_processing` does the same (`src/farmbench/tools/registry/markets.ts:1398-1437`). Seed-1 probes exercised clean-herd processing OK.
- **Routine procedures are species-gated (SP-12 FIXED).** `ROUTINE_PROCEDURES` publishes `allowedSpecies` (`src/farmbench/engine/routine-husbandry.ts:16-70`): `dehorn`, `hoof_trim`, `dental` exclude swine; `castrate` and `tag_id` include swine. `applyRoutineProcedure` returns `SPECIES_NOT_ALLOWED` when the herd species is not allowed (`:116-118`), and the tool handler calls it at `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1249`. This removes the v1 "dehorn/hoof-trim/dental chargeable to pigs" defect.
- **ASF is reportable (SP-11 PARTIAL FIXED).** `REPORTABLE_PATHOGENS` now includes `'asf'` (`src/farmbench/engine/livestock-reportable.ts:15-23`), so `orderStandstill` accepts ASF reports.

## What is broken or missing now

- **SP-11 (Low, PARTIAL): the calibrated ASF response is still dead.** `CALIBRATED_DISEASE_RESPONSE.asfSwine` exists (`src/farmbench/engine/calibrated-livestock.ts:325-326`) and is imported into `livestock-reportable.ts:5`, but no code path consumes it. There are also no PRRS/swine-flu entries in `HERD_PATHOGENS` (`src/farmbench/engine/livestock-disease.ts:7-13`).
- **SP-2 (Medium, PARTIAL): the sow tag is a second vocabulary.** `BREEDING_WINDOWS` keys on `sow`; a resolver exists but callers must remember to use it, so a caller that passes `swine` directly gets no window.
- **Species-denied husbandry actions are still partially centralized.** `speciesDeniedForSwine` is checked in `registry-livestock-husbandry.ts:1232`, implying a second gate alongside `ROUTINE_PROCEDURES.allowedSpecies`; these should be one table to avoid drift.
- **Herd-health SCC task is not dairy-restricted.** `HEALTH_TASKS.scc` in `src/farmbench/engine/herd-health-programme.ts:43-48` remains chargeable to a pig herd; vaccination coverage also still ignores the specific pathogen (`livestock-disease.ts`).

## Exact fixes

1. In `src/farmbench/engine/livestock-reportable.ts`, consume `CALIBRATED_DISEASE_RESPONSE.asfSwine` inside `issueMovementCertificate` / standstill sizing; add `prrs` and `swine_flu` to `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`.
2. Route all breeding lookups through `herdBreedingSpecies` (`src/farmbench/engine/livestock-breeding.ts#herdBreedingSpecies`) so `swine` and `sow` cannot diverge.
3. Merge `speciesDeniedForSwine` into `ROUTINE_PROCEDURES.allowedSpecies` and gate `HEALTH_TASKS.scc` on `dairy_cow` in `herd-health-programme.ts#HEALTH_TASKS`.
4. Make vaccination coverage pathogen-specific in `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`.
