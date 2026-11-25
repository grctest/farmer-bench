# Stage 1 — Orientation

Stage verdict: Fully supported by source — `get_fish_pond_status`, observation, profit levers, and enterprise status are registered, and the aquaculture domain activates from pond presence; a generic enterprise status that omitted pond rows is not relied on.

## Scope

Determine whether pond tools and the aquaculture domain are discoverable before construction.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`get_fish_pond_status` phase `*`); `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`; `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`get_enterprise_status`) | source-verified |
| Provider schema / fallback / aliases | `fieldId`/`field_id`, `pondId` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `get_fish_pond_status` calls `fishPondStatus` and reports growth/survival/harvestReady | source-verified |
| Engine mutation | none | source-verified |
| Scheduler / Night caller | n/a for reads | source-verified |
| Persisted state / invariants | `src/farmbench/engine/active-domains.ts#activeDomains` activates `aquaculture` when ponds exist; `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` compact fish-pond view; `src/farmbench/engine/observe-views.ts#buildObservationTail` | source-verified |
| Ledger / NAV / scoring | pond structure and fish lots in `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

Before any pond exists, read tools are registered; after `build_fish_pond`, `activeDomains` adds `aquaculture` and `domainCapabilityMap` reports `ponds present`, so mutation tools become reachable.

## Negative / guard path

An absent aquaculture seam is a documented legacy state, not a crash; `get_enterprise_status` is not used as a pond catalogue in this audit.

## Source citations

- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`
- `src/farmbench/engine/active-domains.ts#activeDomains`, `#domainCapabilityMap`
- `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`

## Findings

No stage-specific finding.
