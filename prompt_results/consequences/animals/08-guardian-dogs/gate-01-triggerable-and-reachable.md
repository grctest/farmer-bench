# Gate 1 - Triggerable and reachable

Prompt `08-guardian-dogs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/schema**: `buy_livestock` (`guardian_dog`, cap 4), `perform_species_chore`
  (`walk_guardian_dogs`, `repair_yard`, `water_yard`), `register_species_detail`,
  `manage_predation action=assign_guardian|install|hygiene`, `manage_livestock` (feed/water/vet),
  disposal through the death/render path.
- **Availability**: herd/domain gated (`src/farmbench/tools/registry.ts#availableToolsForState`);
  `WORKING_DOG_CAP` 4 (`src/farmbench/engine/livestock-constants.ts`).
- **Handler**: `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`;
  `src/farmbench/tools/registry/predation.ts#predationToolEntries`.
- **Engine**: `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`,
  `#advanceSpeciesChoresNight`; `src/farmbench/engine/predation.ts#assignedGuardianReduction`,
  `#advancePredationNight`.
- **Night caller**: chores, predation, herd tick.
- **Persisted**: dog herd health/head, walk stamp, yardSiting, guardianHerdIds, predation events,
  liability.
- **Observation**: `speciesChoreAlerts`, `predationRiskView`, welfare readouts.
- **Recovery**: care, walk, yard repair/water, reassignment, predator controls, disposal,
  replacement.
- **Buyer/disposal gate**: no products; deadstock refused; disposal cost only.
- **Ledger/NAV**: chore/vet/disposal/replacement cash; liability posting.

Result: **PASS**.
