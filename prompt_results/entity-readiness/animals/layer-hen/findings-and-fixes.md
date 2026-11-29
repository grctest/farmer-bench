# Findings and fixes — laying hen (source-verified re-audit, 2026-11-28)

Every claim is **source-verified** by direct reads of current `src/`; no dispatcher probe was run and no `runtime-probed` claim is made. Severity per prompt §6. Each finding has an exact file/symbol fix plus positive/negative regression scenarios.

## L-F1 — HIGH — HPAI is operator-ordered; no natural poultry draw

**Finding.** `src/farmbench/engine/livestock-disease.ts#pathogensForHerd:35-38` adds `high_path_ai` only for `dairy_cow` (`DAIRY_ADDED_PATHOGENS:27`); `HERD_PATHOGENS:14` has no poultry HPAI. `src/farmbench/engine/livestock-reportable.ts:134-137` explicitly declines a natural poultry draw to preserve seeded baselines. The 6.2-mile control zone and once-only indemnity arise only after `report_disease high_path_ai` → `orderStandstill` (`:229-240`) → `depopulateFollowup`; `lat.md/livestock-systems.md` records this. A layer flock cannot experience the defining catastrophic loss on its own.

**Fix.** Add a seeded low-probability poultry HPAI draw behind a ruleset flag that leaves `standard` baselines/goldens unchanged, or record the operator-only contract as accepted in the prompt/docs.
**Positive regression.** An HPAI order applies the 6.2-mile zone and one indemnity. **Negative regression.** No bird from inside the zone can be sold; a depopulated flock posts no further eggs.

## L-F2 — MEDIUM — Observation's daily egg figure is a catalogue constant, not lay state

**Finding.** `src/farmbench/engine/livestock-depth.ts#enterpriseDailyOutput:428-463` returns `0.85 × head` from the catalogue constant and is consumed only by `src/farmbench/engine/observe-alerts.ts:2166` as `dailyOutput`. The live egg accrual is `livestock-tick-helpers.ts#productUnitsPerHead:477-560` (driven by `dailyProductUnitsPerHead` and a yield multiplier from `layerProductionFactor` photoperiod/molt) and is booked by `species-husbandry.ts#SPECIES_CHORES.collect_eggs:115,233`. NOTE: `tools/registry/poultry.ts:238,247,249` does publish `moltCount`, `photoperiodHours` and a live `layMultiplier` through `manage_poultry action=status` — so the *status tool* is live; the gap is limited to the observation row that the agent reads first.

**Fix.** In `observe-alerts.ts:2166`, publish `uncollectedEggs`, `layMultiplier` (from `poultry.ts#layerProductionFactor`) and the enabling `perform_species_chore action=collect_eggs` id; retain `enterpriseDailyOutput` as catalogue reference only.
**Positive regression.** Observed eggs match nightly accrual. **Negative regression.** Molt suppresses both the accrual and the published figure.

## L-F3 — MEDIUM — Market-weight drift between prompt and shipped curve

**Finding.** Prompt §3.6 states 0.04 kg birth → 1.8 kg market at 126 days / 2.0 kg mature; `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES.layer:123-134` sets both `marketWeightKg` and `matureWeightKg` to `2`. The calibrated 540-day productive horizon (`calibrated-livestock.ts:70-75`) is a separate curve, as the prompt notes.

**Fix.** Correct the prompt's 1.8 kg figure to 2.0 kg (doc-only; do not change the engine or regenerate goldens).
**Positive regression.** `weightAtAgeKg('layer',126) === 2`. **Negative regression.** A contract asserting 1.8 is flagged as doc drift.

## L-F4 — LOW — `survivorsAfterDays` remains an advisory re-export

**Finding.** `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays:105-114` has no live caller; its only other occurrence is the re-export at `livestock.ts:8`. Mortality settlement is `livestock-tick-helpers.ts#settleMortality`; `lat.md/livestock.md` labels the projection advisory. Its arithmetic cannot change inventory.

**Fix.** Keep advisory or add a cohort-readout caller; never credit deaths from it.
**Positive regression.** A readout shows expected survivors. **Negative regression.** No inventory mutation from the projection.

## L-F5 — LOW — No days-to-molt field in the flock observation

**Finding.** `poultry.ts#layerProductionFactor:475` and `#startForcedMolt:397` are live (45-day `MOLT_RECOVERY_DAYS:26`), and `manage_poultry action=status` reports `moltCount`/`photoperiodHours`/`layMultiplier` (`tools/registry/poultry.ts:238-249`), but no observation field names days-to-molt, the photoperiod gap, or the enabling `molt`/`light` action.

**Fix.** Add `daysToMolt`/`moltRecoveryRemaining` and `photoperiodHours` to the flock observation with the enabling `manage_poultry action=molt|light` id.
**Positive regression.** Agent sees the window before culling. **Negative regression.** A stale/absent field fails the observation invariant.

## Now-fixed / resolved (not current defects)

- **Stale "starter_head has no live consumer" — RESOLVED:** `tools/livestock/livestock.ts#livestockGuide:50` publishes `layerStarterHead` via provider-visible `get_livestock_guide`; catalog `starter_head` = 60 (`catalog/data/animals/animals.json:8`).
- **Stale "no egg-collection routine" — RESOLVED:** `species-husbandry.ts#SPECIES_CHORES.collect_eggs:115` with `perform_species_chore` and once-per-phase guard (`:65,233`).
- Live and **not** findings: `HERD_CAPACITY_CAPS.layer=1500` (`registry-livestock-sales.ts:1316`) + `HERD_HOUSING_CAPS.layer=1500` (`livestock-constants.ts:50`); 1.12 range premium; `evaluateRation`/`rationSwitchPenalty`; withdrawal sale gate; `cullClassForHerd` spent-hen rule (`livestock-cohorts.ts:1383-1398`); 21-day hatchery seam (`poultry.ts`); FEC/drench/withdrawal programme.
