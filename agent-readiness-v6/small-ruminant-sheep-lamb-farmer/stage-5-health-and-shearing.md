# Stage 5 — Health and shearing

Stage verdict: Partially functional — FEC drench, vaccines, treatments, and herd-work sessions are wired, but `shear_wool` never writes the care stamp that `shearReliefActive` reads.

## Scope

`husbandry_task vaccinate`, `manage_livestock treat` with withdrawal, FEC/drench/programme_status, herd-work weigh/drench, `shear_wool` and `husbandry_task shear`, shared `woolLastShearYearIndex`, and `shearReliefActive` without double-clipping.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`husbandry_task`), `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`, `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`, `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`shear_wool`) | source-verified |
| Provider schema / fallback / aliases | FEC/product/withdrawal aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | parasite handler uses state-derived `fecEpg`/plan; treatment records withdrawal; both shear handlers check the annual gate | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#shearWool` (mints WOOL lot, sets `woolLastShearYearIndex`); `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` shear writes `care.lastShear*` via `src/farmbench/engine/care.ts#recordCareTask`; `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive`, `#shearingYield` | source-verified |
| Scheduler / Night caller | FEC/programme state persisted across ticks; herd-work Night via `advanceHerdWorkNight` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`; one wool lot per year via shared gate | source-verified |
| Observation | `get_species_status`, `get_welfare_report`, treatment/withdrawal records | source-verified |
| Ledger / NAV / scoring | wool lot `valueCents` in inventory; heat relief affects condition/health in tick and NAV | source-verified |

## Positive path

`perform FEC test` writes a burden; drench uses state `fecEpg` and resistance (`handleParasiteActions`); `husbandry_task shear` (sheep, unshorn this year) calls `recordCareTask(..., 'shear', ...)`, writing `care.lastShearYearIndex/lastShearDay`, so `shearReliefActive` returns true within the 120-day window; `shearingYield` mints 8 lb/head.

## Negative / guard path

`shearWool` and `husbandry_task shear` share `woolLastShearYearIndex`, so a second clip in the same year returns `ALREADY_SHEARED`. However `shearWool` writes only that field, not `care.lastShear*`; a farm that shears via `shear_wool` gets a wool lot but never receives advertised heat/flystrike relief, and the shared gate blocks the path that would set it.

## Source citations

- `src/farmbench/engine/animal-enterprises.ts#shearWool`
- `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive`, `#shearingYield`, `#SHEAR_RELIEF_DAYS`
- `src/farmbench/engine/care.ts#recordCareTask`
- `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
- `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`

## Findings

- **F12-02 (Medium)** — `src/farmbench/engine/animal-enterprises.ts#shearWool` does not write `herd.care.lastShearYearIndex`/`lastShearDay`, leaving `shearReliefActive` false after `shear_wool` and blocking the alternate shear path via the shared annual gate. See findings-and-fixes.md.
