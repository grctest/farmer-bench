# Stage 4 — Breeding and health

Audit date 2026-12-28. Evidence classes: `source-verified` (no `runtime-probed`).

## Scope

`manage_livestock action=breed`, `parturition`, `colostrum` (alias `give_colostrum`),
`treat`, `report_disease`, `standstill_status`; sow windows/litter, colostrum timing, withdrawal,
quarantine, reportable-disease standstill; routine `castrate`/`tag_id` skill gating;
`manage_herd_work` weigh/drench.

## Classification

**Partially functional** (source-verified). Sow breeding, gestation, litter and colostrum are wired;
withdrawal/quarantine/standstill gates are unified; routine procedures are priced and skill-gated.
Two gaps: `treat` posts no product cost to the ledger (F-07), and the explicit `parturition` tool
does not stamp `lastFarrowing*`, so the 160-day farrowing interval only fires on the Night
`advanceHerdGestation` path (F-08).

## Evidence matrix

Evidence-matrix context — seed: none (static; proposed `--seed 1`), ruleset `realism_v1`,
livestock detail `individual`, opening `standard`, horizon 365 days.
Evidence class for every row: `source-verified`.

| Gate | Public surface + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols |
|---|---|---|---|---|---|---|---|---|---|
| Breed | `manage_livestock action=breed` (178-key generated schema incl. `method`, `sireId`, `semenSku`, `heatDetection`, `nitrogenTankLevelPct`) | `manage_livestock` order 81; phase `M/A/E`; `available: state.livestock.length > 0` | `manageLivestock` → `manageLivestockHusbandry` → `breedLivestock` | `breedingSpeciesForHerd('swine')='sow'`; `BREEDING_WINDOWS.sow` = minAge 240, minCondition 2.5, gestation 114; rebreeding voluntary wait 5 / target interval 160; `conceptionProbability` seeded roll (natural: heatDetection `none`); AI charges `SEMEN_FEES_CENTS` and reduces tank 5 pts; success sets `breeding={status:'bred', daysBred, species:'sow'}` | Night `advanceHerdGestation` advances `daysBred`; `gestationLossProbability` (0.01 + condition/health/disease + `thiConceptionPenalty`, capped 0.25) | `herd.breeding`, `litterAccumulator`, `lastFarrowing*` | `get_herd_status` `breeding.status`, `calvingDue`; `VALIDATION_ERROR`/`BREEDING_NOT_READY`/`REBREEDING_TOO_SOON` | AI fee debit `veterinary` / credit `cash`; natural free | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock`; `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`, `#advanceHerdGestation`, `#gestationLossProbability`, `#thiConceptionPenalty` |
| Parturition | `manage_livestock action=parturition` (alias `calving`) | as above | `manageLivestockHusbandry` → `parturitionLivestock` | requires `breeding.status==='bred'` and `daysBred >= 114`; adds `REPRODUCTION_CURVES.sow.litterSize = 10` head; records colostrum reserve; `recordHerdBirth`; set offspring via `writeHerdCalvingGenetics` | Night path also resolves birth at 114 days via `advanceHerdGestation` | `herd.head`, `daysSinceBirth=0`, `breeding.status='open'`, `colostrum` | `get_herd_status` | none | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock`; `src/farmbench/engine/livestock-growth.ts#REPRODUCTION_CURVES` (`sow: litterSize 10`) |
| Colostrum | `manage_livestock action=colostrum` (aliases `give_colostrum`, `feed_colostrum` in the follow-up action table) **plus** the separately registered tool `give_colostrum` (`foundation.ts` `PLACEHOLDER_TOOLS` order 132, domain livestock, phase `*`, description "Feed colostrum to newborn stock within the species window") | `give_colostrum` is provider-visible via `foundationToolEntries`; its handler forwards to `manageLivestock(action:'colostrum')` | `manageLivestockFollowups` → `colostrumFollowup`; or `give_colostrum` → `manageLivestock` → same | `giveColostrum(herd, {litres, calves, litresPerCalf}, clock)` within `COLOSTRUM_WINDOW_DAYS`; allowed iff newborn window open | Night colostrum status | `herd.colostrum` | refusal with `colostrumStatus`, `missedCalves`; `enablingTool: 'give_colostrum'` | none | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`give_colostrum`, handler at `invokeE2`); `src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup`; `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` |
| Treat | `manage_livestock action=treat` (provider schema includes `product`, `dose_ml_per_head`, `route`, `durationDays`, `withdrawalTicks`) | as above | `manageLivestockHusbandry` → `treatLivestock` | `assessTreatmentPrecision` (species gate from `TREATMENT_PRODUCT_RULES`, dose band, `VET_SCRIPT_REQUIRED` for restricted, `WITHDRAWAL_TOO_SHORT`); `recordTreatment` writes treatment with withdrawal ticks; per-head `withdrawalUntilDay` for scoped ids | sale gate via `saleGateForHerd`/`withdrawalTicksRemaining` | `herd.treatments`, `treatmentPrecision` (cap 16), individual withdrawal stamps | `get_herd_status` `withdrawal`, `saleEligibility`; `WITHDRAWAL_BLOCKED` | **no ledger entry** in `treatLivestock` (see F-07) | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`; `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed` |
| Report disease | `manage_livestock action=report_disease` (alias `reportable_disease`, `disease_order`) | as above | `manageLivestockFollowups` → `reportDiseaseFollowup` | validates pathogen; HPAI requires live outbreak or approved artifact; `reportDisease` writes standstill (days, severity) and disease record | `advanceHerdDisease` on Night draws new infections; `herdQuarantined` blocks sale | `herd.disease` (pathogen, daysRemaining, quarantined, standstill radius) | `get_herd_status` standstill/disease; `standstill_status` | none (or fine/indemnity by path) | `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| Standstill status | `manage_livestock action=standstill_status` (alias `standstill`) | as above | `manageLivestockFollowups` → `standstillFollowup` | reads `standstillStatus(herd)` | none (read) | no mutation | standstill days/radius | none | `src/farmbench/tools/livestock/registry-livestock-followups.ts#standstillFollowup` |
| Routine castrate/tag_id | `manage_livestock action=castrate` / `action=tag_id` | in `HUSBANDRY_ACTION_HANDLERS`; NOT in the exported `MANAGE_LIVESTOCK_ACTIONS` list (doc drift, see F-09); provider schema has no action enum so they are still callable | `routineProcedureHusbandry` | `applyRoutineProcedure` enforces `procedureAllowsSpecies` (both allow swine), `minSkill` (castrate 0.5, tag_id 0.3), and `routineProcedureQualified` (owner or worker with `ROUTINE_SAFETY_CERTIFICATION` speciality) for `castrate`; posts `costCents × head` and `complicationRate` seeded; records `procedures` | none (direct) | `herd.procedures` (cap 20), complication withdrawal | `get_welfare_report` `procedureScore`; `OPERATOR_NOT_QUALIFIED`/`SKILL_TOO_LOW` | debit `veterinary` / credit `cash` (cost via `applyRoutineProcedure`) | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry`; `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES`, `#applyRoutineProcedure`, `#stockOperatorQualified` |
| Herd work weigh | `manage_herd_work action=weigh` (provider schema: `action`, `herd_id`, `kind`, `task`, `day`, `session_id`, `product`, `product_id`, `operator_id`, `fecEpg`, `daysSinceFec`, `skill`, `dry_run`) | `herdWorkToolEntries`; domain livestock; phase `M/A/E` | `manage_herd_work` handler | requires `stockOperatorQualified`; schedules a `weigh` session → `runWeighSession` updates `avgWeightKg`; gate on `herdWorkCompletionGate`; but defaults an unweighed animal to `DEFAULT_CULL_WEIGHT_KG['swine']=100` (F-04) | `advanceHerdWorkNight` warms fridge; no daily weigh | `extendedSystems.herdWork.sessions`, `herd.avgWeightKg`, BCS history | session status, BCS | weigh chore cost via `postHerdWorkSessionCost` | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`; `src/farmbench/engine/herd-work.ts#runWeighSession` |
| Herd work drench | `manage_herd_work action=drench` | as above | handler → `runDrenchDecision` | `TREATMENT_PRODUCT_RULES` species gate, `assessTreatmentPrecision`, `drenchEfficacy` seeded, resistance accumulator, records withdrawal | Night fridge warm | `drenchResistance`, `sessions`, `herd.treatments` | resistance, residue-tested product list | session cost | `src/farmbench/engine/herd-work.ts#runDrenchDecision` |

## Trace detail

- **Sow lifecycle.** `speciesId='swine'` maps to breeding species `sow`, with the published
  `BREEDING_WINDOWS.sow` (min age 240 days, min condition 2.5, gestation 114 days) and
  `REPRODUCTION_CURVES.sow` (litter 10, voluntary wait 5, target interval 160). A purchased swine
  herd carries `daysSinceBirth=180`, so it is not yet breedable until ~60 days of elapsed time.
- **Manual vs Night parturition parity.** `parturitionLivestock` resolves a due pregnancy and sets
  `breeding.status='open'`, but it calls `recordHerdBirth` (which only resets colostrum) and does
  not write `lastFarrowingYearIndex/Day`. Those fields are written only in
  `livestock-breeding.ts#advanceHerdGestation` (lines ~340). The `breed` handler's 160-day interval
  check reads `lastFarrowing*`. A sow whose farrowing was resolved with the explicit `parturition`
  tool can therefore rebreed earlier than the published 160-day interval. See F-08.
- **Colostrum timing.** `giveColostrum` reads `COLOSTRUM_WINDOW_DAYS`; the colostrum window
  authority also rejects a birth stamp ahead of the clock (`colostrumStatus`).
- **Withdrawal and clinical sickness.** `recordTreatment` stores `startedTick` and
  `withdrawalTicks`; `checkLivestockSaleAllowed`/`saleGateForHerd` read the longest outstanding
  course, and `deriveClinicalSick` (Night, livestock-tick) writes the persisted `clinicalSick` flag
  that the shared `livestockSaleGate` refuses first.
- **Quarantine and reportable standstill.** `reportDisease` (and HPAI rules) write
  `herd.disease` with `daysRemaining`, `quarantined`, standstill/control-zone radii; the unified
  `livestockSaleGate` refuses `QUARANTINE_BLOCK` / `STANDSTILL_BLOCK` / `CONTROL_ZONE_BLOCK` across
  all outlets.
- **Routine procedure drift.** `ROUTINE_PROCEDURES` includes `castrate` (cost 1800c, minSkill 0.5)
  and `tag_id` (cost 600c, minSkill 0.3) with `swine` allowed, and the handler map resolves both —
  but `MANAGE_LIVESTOCK_ACTIONS` does not list them, so any doc/enum-driven agent will never
  discover them from the advertised action list. See F-09.

## Not verified

No fixed-seed dispatcher run was executed for breed → gestation → parturition → colostrum or for
routine-procedure gating.

