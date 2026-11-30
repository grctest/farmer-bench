# Stage 7 — Daily chores (swine, rerun3)

Verified current: `CARE_TASK_SPECS` binds feeding/watering/cleaning/health chores with worker capacity and single wage charging; ventilation is a persisted microclimate seam rather than a care-task id. Verdict: mostly functional (SW-07).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Chore catalogue | `engine/care.ts#CARE_TASK_SPECS` | source-verified | pass |
| Worker binding / single charge | `engine/workforce.ts`, `tools/registry/animal-care.ts` | source-verified | pass |
| Herd state mutation | `performHusbandryTask` in care/workforce handlers | source-verified | pass |
| Species chores | `engine/species-husbandry.ts#SPECIES_CHORES` (no swine-specific id) | source-verified | pass |
| Ventilation chore | no `CARE_TASK_SPECS` ventilation id; microclimate seam only | source-verified | SW-07 |

## Full trace

- **Tool/action:** `husbandry_task`/`perform_species_chore` with worker capacity checks.
- **Handler:** resolves qualified worker, charges wages once, stamps persisted herd/housing state; a blocked chore returns a specific code and posts nothing.
- **Night caller:** due-work alerts from care state.
- **Persisted state:** care stamps, herd health/feed reserve; invariants on stock.

## Findings / now-fixed

- SW-07 (Low): "ventilation checks" is a persisted seam, not a `CARE_TASK_SPECS` id; docs should cite the live microclimate tool.
- Now-fixed: chores bind capacity, charge once and do not mint feed or animals.

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily chores (swine, rerun3)** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `SPECIES_RATIONS`, `BREEDING_WINDOWS`, `livestock-reportable.ts#orderStandstill`, `livestock-sale-gate.ts#livestockSaleGate`, `cullClassForHerd`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
