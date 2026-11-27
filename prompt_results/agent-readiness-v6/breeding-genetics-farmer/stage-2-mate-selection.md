# Stage 2 — Mate selection

## Stage verdict

Partially functional. `selectMatings` uses pedigree inbreeding and an inbreeding ceiling with ledger-derived candidates, but caller-supplied sires/dams with self-declared EPDs are merged into the recommendation set, and recommendations remain read-only (source-verified; runtime not re-probed).

## Scope

Verify `manage_livestock action=genetics|mating_plan` and `get_genetics`: ledger-derived versus caller-supplied candidates, selection-index weights, pedigree coefficient, ceiling rejection, species/age/condition gates, and whether recommendations mutate breeding state.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` in `src/farmbench/tools/livestock/livestock.ts`; `get_genetics` in `advancedSystemsToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `sires`, `dams`, `epds`, `ancestors`, `maxPairs`, `goal` in `input-schema-fallbacks.ts:209-214,788-792`. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `matingRecommendations` in `registry-livestock-depth.ts:725-748`; `parseBreedingCandidates` (:752+). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-genetics.ts#ledgerBreedingCandidates` (:453-493), `#selectMatings` (:197), `#selectionIndex`, `#inbreedingCoefficient` (:158), `#pedigreeInbreedingPct` (:366). Recommendations are read-only. | source-verified |
| Scheduler / Night caller | None; mating recommendations do not mutate `breedingInputs`. | source-verified |
| Persisted state / invariants | Genetics ledger records; `assertStateInvariants`. | source-verified |
| Observation | `get_genetics` returns `recommendations`, `ledger`, `pedigreeDepthCap`. | source-verified |
| Ledger / NAV / scoring | No sale/settlement consumer of a recommendation. | source-verified |

## Positive path

The agent requests a mating plan with a goal; ledger candidates are ranked by `selectionIndex`, pairs above the inbreeding ceiling are excluded, and the plan is returned for inspection.

## Negative / guard path

An over-ceiling pair is rejected; unknown species/age gates apply. Caller-supplied EPDs can shift the ranking (BG-15).

## Citations

`src/farmbench/engine/livestock-genetics.ts#ledgerBreedingCandidates` (:453), `#selectMatings` (:197), `#selectionIndex`, `#inbreedingCoefficient` (:158); `src/farmbench/tools/livestock/registry-livestock-depth.ts#matingRecommendations` (:725).

## Stage findings

- **BG-15 — Medium — still-open:** caller-supplied candidates with self-declared EPDs influence recommendations; see findings-and-fixes.md.
