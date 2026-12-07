# Stage 2 — Establishment

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tool: `establish_perennial_block`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Schema aliases | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (lines 147-199) | source-verified | `fieldId/field_id`, `cropId/crop/crop_id`, `trainingSystem/training_system`. |
| Catalog exclusion | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` not in annual catalog; registry description | source-verified | Orchard ids are block-level only. |
| Establish handler | `src/farmbench/engine/perennial-blocks.ts#establishBlock` (lines 328+) | source-verified | Validates field, crop, training; posts capital; creates structure. |
| Block value | `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` (lines 251-264) | source-verified | Acres × establishment cost × training cost factor. |
| Structure id | `src/farmbench/engine/perennial-blocks.ts#blockStructureId` (line 246) | source-verified | `PERENNIAL-<fieldId>`. |
| Field occupancy | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` + `PerennialBlockState` | source-verified | Annual `plant_field` is refused on an occupied field. |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | source-verified | Block state validated. |

## Trace

- Exposed: one registry entry; schema admits every alias and requires field + crop + training.
- Reachable: requires an eligible empty field and cash; `perennialCapacityGate` gates hours.
- Executed: `establishBlock` mutates the field's `perennialBlock` and adds a NAV-bearing structure.
- Effective: `perennialBlockFactor` and `harvestBlock` read the persisted block, not caller labels.
- Observable: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, capacity gate codes.
- Settled/durable: structure basis enters NAV once via `perennialStandValueCents`/`scoreFarmRun`.

## Verdict

**Fully functional (source-supported).** Establishment is priced, validated and NAV-posted. Runtime not re-probed.
