# Stage 1 — Orientation

Stage verdict: Fully supported by source — herd, species, welfare, predation, observation, and profit-lever reads are registered and surface due dates, care reasons, BCS, cover, predator risk, and enabling tools; runtime visibility was not probed.

## Scope

`get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation status`, `get_observation`, `get_profit_levers`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`get_herd_status`), `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`get_welfare_report`), `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` (`get_species_status`), `src/farmbench/tools/registry/predation.ts#predationToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified |
| Provider schema / fallback / aliases | species/head aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | read-only status handlers; `get_species_status` uses `speciesChoreAlerts` | source-verified |
| Engine mutation | none | source-verified |
| Scheduler / Night caller | n/a for reads | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, `#assertPredationState` | source-verified |
| Observation | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` feeds `src/farmbench/engine/observe-views.ts#buildObservationTail` and `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV / scoring | herd value bucket via `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` in `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | source-verified |

## Positive path

Species status reports chore due state with `enablingTool: 'register_species_detail'` for unregistered herds; observation publishes care/predation alerts; welfare report exposes BCS, heat, and stocking pressure.

## Negative / guard path

Read-only tools bypass mutation locks; absent species detail yields neutral status without crashing.

## Source citations

- `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`
- `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`
- `src/farmbench/engine/observe.ts#buildObservation`

## Findings

No stage-specific finding.
