# Stage 4 — Daily care (chicken)

**Stage verdict:** Partially functional.

**Scope:** `manage_livestock feed/water/collect`, `manage_water`, `perform_species_chore` (`check_brooder`/`manage_litter`/`collect_eggs`), `husbandry_task` bedding/cleaning/inspection, `manage_predation` register/install/hygiene/status/dispose; costs, care ledgers, litter/egg units, predator efficacy, disposal and scheduler bypass.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/predation.ts#predationToolEntries`, `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | source-verified | All provider-visible. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Generated schemas expose action keys. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Direct chores are not work orders. |
| Handler | `src/farmbench/tools/registry/animal-care.ts:244-281` | source-verified | `husbandry_task` pays a care fee, records care, credits reserves. |
| Engine mutation | `src/farmbench/engine/care.ts#creditCareReserves`, `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` | source-verified | Feed value at 30¢/kg; eggs at 12 units/dozen. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | `advancePredationNight` wired; species-chore pass absent (CHK-07). |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` | source-verified | Predation records bounded. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Care-due reasons published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Care fees post; credited reserves do not debit inventory. |

## Positive path

Inventory-backed `feed`/`water` consume lots and debit value; predation registration/install charges once and `assertPredationState` bounds records; litter/brooder chores stamp detail fields after paying the chore cost.

## Negative / guard path

`performSpeciesChore` rejects wrong species and duplicate same-day `collect_eggs`; `creditCareReserves` no-ops on zero-head herds. However, `collect_eggs` accepts a broiler detail kind and adds `head*0.08*12` units with no laying/molt/withdrawal check, and `husbandry_task feed` credits value without consuming any lot.

## Findings

- CHK-01 (Critical): `collect_eggs` mints egg units — [findings-and-fixes.md](findings-and-fixes.md).
- CHK-02 (Critical): free feed reserve value — [findings-and-fixes.md](findings-and-fixes.md).
- CHK-07 (Medium): `advanceSpeciesChoresNight` has no Night caller — [findings-and-fixes.md](findings-and-fixes.md).
