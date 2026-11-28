# Findings and fixes — laying hen

Severity: Critical/High/Medium/Low per prompt. Every finding has an exact file/symbol fix and positive/negative regression scenarios. All claims are source-verified against current code; no dispatcher runtime success is claimed.

## L-F1 — HIGH — HPAI is operator-ordered; no natural poultry draw
**Finding.** `livestock-disease.ts#pathogensForHerd:34-39` adds `high_path_ai` only for `dairy_cow`; `HERD_PATHOGENS:14-19` has no HPAI for layers. `livestock-reportable.ts:134-137` explicitly declines to introduce a natural poultry HPAI draw to preserve seeded baselines; the 6.2-mile zone (`CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles`) is created only after `report_disease high_path_ai` → `orderStandstill:201` → `depopulateFollowup:501`. This matches `lat.md/livestock-systems.md#Movement, processing, and reportables:63`.
**Fix.** Add a seeded low-probability HPAI draw behind a ruleset flag (leaving `standard` baselines unchanged), or record the operator-only contract as accepted in the prompt/docs.
**Regressions.** + order applies zone and one indemnity. − no sale from inside the control zone.

## L-F2 — MEDIUM — Egg observation is a constant advisory figure, not lay state
**Finding.** `enterpriseDailyOutput('layer',head)` (`livestock-depth.ts:428-463`) returns `0.85 × head` from the catalog constant and is consumed only by `observe-alerts.ts:2166` as `dailyOutput`. The live egg accrual is `livestock-tick-helpers.ts#computeDailyProductUnits:549-557` via `layerProductionFactor` (photoperiod/molt) and is booked by `species-husbandry.ts#performSpeciesChore('collect_eggs')` (`species-husbandry.ts:115,233`). No `uncollectedEggs` or lay-state figure reaches `buildObservation`.
**Fix.** Publish `uncollectedEggs`, `layMultiplier` and the enabling `perform_species_chore` id in the herd observation; keep `enterpriseDailyOutput` as the catalogue reference only.
**Regressions.** + observed eggs match nightly accrual. − molt suppresses both accrual and the published figure.

## L-F3 — MEDIUM — Market-weight drift between prompt and shipped curve
**Finding.** Prompt says 0.04 kg birth → 1.8 kg market at 126 days with 2.0 kg mature; `livestock-growth.ts#SPECIES_GROWTH_CURVES.layer:123-134` sets both `marketWeightKg` and `matureWeightKg` to `2`, and `lat.md/livestock-systems.md#Nutrition and growth:33` documents 2.0 kg at day 126. The calibrated 540-day productive horizon (`calibrated-livestock.ts:70-75`) is a separate curve, as the prompt notes.
**Fix.** Correct the prompt's 1.8 kg figure to 2.0 kg (do not change the engine or regenerate goldens for a doc-only drift).
**Regressions.** + `weightAtAgeKg('layer',126) === 2`. − 1.8 asserted in a contract test → doc drift flagged.

## L-F4 — LOW — `survivorsAfterDays` remains an advisory re-export
**Finding.** `calibrated-livestock.ts#survivorsAfterDays:105-114` has no live caller; the only other occurrence is the re-export at `livestock.ts:8`. `lat.md/livestock.md:9,15,19` correctly labels it a projection, not the settlement authority (`livestock-tick-helpers.ts#settleMortality`). Its 0.0002/day arithmetic cannot change inventory.
**Fix.** Keep as advisory, or add a cohort-readout caller; never use it to credit deaths.
**Regressions.** + readout shows expected survivors. − no state mutation from the projection.

## L-F5 — LOW — No days-to-molt forecast in observation
**Finding.** `poultry.ts#layerProductionFactor:446-475` and `#startForcedMolt:368-401` are live (45-day `MOLT_RECOVERY_DAYS`), and `manage_poultry action=status` reports `moltCount`/`photoperiodHours` (`tools/registry/poultry.ts:217-247`), but no observation field names days-to-molt or the photoperiod threshold gap.
**Fix.** Add `photoperiodHours`, `stimulatoryHours`, `daysToMolt` (or `moltRecoveryRemaining`) to the flock observation with the enabling `manage_poultry action=molt/light` tool.
**Regressions.** + agent sees the window before cull. − stale or absent field fails the observation invariant.

## Now-fixed (stale findings removed)
- **Stale F3 "starter_head has no live consumer" — FIXED:** `tools/livestock/livestock.ts#livestockGuide:33-50` publishes `layerStarterHead` through the provider-visible `get_livestock_guide` tool.
- **Stale F7 "no egg-collection routine" — FIXED:** `species-husbandry.ts#SPECIES_CHORES.collect_eggs:115` with `perform_species_chore` and once-per-phase guard; docs `lat.md/livestock-systems.md#Species-specific husbandry:89-93`.
- Housing cap (1,500), range premium (1.12 via `housing.ts#eggPremiumMultiplierFor` + registry sales), `evaluateRation`, withdrawal gate, cull class and 21-day hatchery seam were all source-verified live and are not findings.
