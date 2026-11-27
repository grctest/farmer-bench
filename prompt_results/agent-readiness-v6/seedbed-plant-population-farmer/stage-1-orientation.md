# Stage 1: Orientation — seedbed-plant-population-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`get_field_status` (`*`), `get_soil_status`/`get_soil_report` (`*`), and `get_replant_advice` (`*`): texture, water-filled pore space, trafficability, prior stand, seed/lime/compaction state, emerged population and replant feasibility; blocked fields must name the enabling operation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status`, `get_soil_status`, `get_replant_advice` in `observabilityToolEntries` (`*`); `get_soil_report` in `observeToolEntries` (`*`) | source-verified |
| Provider schema / fallback / aliases | Fallback keys include `fieldId`/`field_id`, `crop`/`cropId`/`crop_id`, `zoneId`, `plantingDay`; all read-only | source-verified |
| Dispatcher validation | `validateToolArgs` closed schema; unknown field returns `UNKNOWN_ID` | source-verified |
| Handler | Field rows publish texture, `soil.waterMm`, trafficability reason, `compaction`, `lime`, `stoneLoad`, `cropStand`; `get_replant_advice` computes trigger/crust/feasibility | source-verified |
| Engine mutation | None | source-verified |
| Scheduler / Night caller | Reads consume persisted field/stand state; no mutation | source-verified |
| Persisted state / invariants | Reads from `field.soil`, `field.cropStand`, `field.coverGrazingPaddock` | source-verified |
| Observation / alert | `buildObservation` publishes enabling tools for compaction, frost and work windows | source-verified |
| Ledger / NAV / scoring | No settlement effect from reads | source-verified |

## Positive path

An agent reads texture, soil water, trafficability, prior stand and lime/compaction state before deciding on a population and seedbed setup.

## Negative / guard path

An unknown field id returns `UNKNOWN_ID`; a stand without an emerged-population reading yields `replantRecommended: false`. The feasibility figure can disagree with the replant pricing gate (M-57-2).

## Exact source citations

- src/farmbench/tools/registry/observability.ts#observabilityToolEntries#get_field_status#get_soil_status#get_replant_advice
- src/farmbench/tools/registry/observe.ts#get_soil_report
- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/soil.ts#soilTrafficabilityReason#waterFilledPoreSpace

## Evidence labels

**source-verified** for all traced rows; **historical** for prior leads. No **runtime-probed** claim.

## Stage-specific findings

- **M-57-2 (Medium)** — feasibility GDD multiplier disagrees with the gate; detailed in stage 5.
