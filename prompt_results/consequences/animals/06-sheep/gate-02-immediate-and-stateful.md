# Gate 2 - Immediate and stateful

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified**; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: `rotate_pasture`/`graze_paddock` (grazing),
  `manage_livestock action=minerals` (copper), `perform_species_chore choreId=hoof_check|parasite_check`,
  `shear_wool` / `husbandry_task task=shear`, `manage_predation action=register|install|assign_guardian`.
- **Registration and availability predicate**: all phase-gated (`M/A/E`); livestock tools
  admitted when `hasDomain(state,'livestock')` where listed in
  `src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS`.
- **Handler**: `src/farmbench/tools/registry/housing.ts` (paddock invokers);
  `src/farmbench/tools/livestock/registry-livestock-followups.ts` (minerals);
  `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`;
  `src/farmbench/tools/registry/crop-animal-expansion.ts` (shear_wool);
  `src/farmbench/tools/registry/animal-care.ts` (husbandry_task);
  `src/farmbench/tools/registry/predation.ts#predationToolEntries`.
- **Engine mutation** (first persisted change for each case):
  - Grazing: `src/farmbench/engine/grazing.ts#grazePaddock` lowers `forageKgHa` and
    `residualCm`, resets `restDays` to 0 and raises `parasiteLoad` by
    `PARASITE_GAIN_PER_GRAZE_DAY * days` (0.05/day), clamped to 1.
  - Parasite consequence: `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd`
    converts the paddock load into `intakeFactor` (1 - 0.25*load), `healthPenaltyPerDay`
    (load*0.3) and `fecTargetEpg`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
    applies them to the Night health penalty and mortality share.
  - Copper: `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` writes head
    loss, `healthPct`, `valueCents`, a group treatment record (herd detail) or per-animal
    `diseaseId: 'copper_toxicity'` + `withdrawalUntilYearIndex/Day` (individual detail),
    and `copperAttributionCapped` over the 100-head stamp cap. `#applyNightlyCopperDose`
    appends one `copperDoseStamps` key per (lot, year, day), capped at 16.
  - Chores: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` stamps
    `speciesDetail.lastChoreId/YearIndex/Day/Phase` and `lastHoofCheck*` or
    `lastParasiteCheck*`, records a `foot_trim`/`deworm` care task and adds
    `profile.healthDelta` (+2 hoof, +3 parasite) health.
  - Wool: `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip` stamps
    `woolLastShearYearIndex` and appends inventory lot `WOOL-<year>-<herdId>` with the
    settled grade and value.
  - Predation: `src/farmbench/engine/predation.ts#advancePredationNight` appends a
    `HerdPredationState.events` record, removes head through `removeHeadAndValue` on a
    kill, appends a `death` movement and posts the write-off.
- **Scheduler/Night caller**: `src/farmbench/engine/livestock.ts#updateLivestock`,
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
  `src/farmbench/engine/predation.ts#advancePredationNight`.
- **Persisted state**: see the Gate 1 field list. All first effects are on `FarmState`
  (herd, paddock or inventory), not in a notice only.
- **Observation/alert**: `PADDOCK_PARASITE_LOAD` at load >= 0.3, `HERD_ATTRITION`
  realized-loss notice, `HUSBANDRY_DISCIPLINE`, `COPPER_TOXICITY` outcome tag, copper
  withdrawal block in `get_herd_status`, `SPECIES_CHORE_MISSED`, `PREDATION_EVENT`.
- **Recovery action**: rest/rotate, drench with FEC, sheep-mineral, footbath/hoof check,
  vet treatment, cull, shear, predator controls.
- **Buyer/disposal gate**: `livestockSaleGate` reads treatment/individual withdrawal and
  quarantine; `processorDeliveryAcceptance` reads welfare/weight/clinical sickness.
- **Ledger/NAV settlement**: copper vet fee debits `veterinary`; predation kills post
  `livestockWriteOffEntries`; mortality debt is carried on the herd and applied to head
  loss by `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`.
- **Exact source symbol and evidence class**: symbols above are **source-verified**.

## Verdict

**PASS.**

Every audited failure class changes persisted state on its first effect: paddock
forage/residual/parasite/rest, herd health/mortality debt, copper stamps and withdrawal
stamps, chore check stamps, wool shear year and wool lot, and predation events plus head
loss. No case was found where the first effect is only a notice.
