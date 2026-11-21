# Stage 5 — Straw fate

Do bale/chop/graze records per field feed residue and nutrient accounting?

## Intended behavior

`lat.md/crop-operations.md#Harvest logistics` states `setStrawFate` "records bale/chop/graze on the field for residue and nutrient accounting". `lat.md/crops.md#Tillage strategy and field plans` describes residue retention on `till` passes through `applyFieldOperationCompletion`, and `lat.md/crop-operations.md#Nutrient uptake and settlement` describes nutrient export at harvest. The persona uses straw-fate calls to manage residue and nutrients.

## What works now

- `manage_harvest action=straw` is exposed and validates the closed vocabulary `bale | chop | graze` (`src/farmbench/tools/registry/harvest-logistics.ts:71-88`). An invalid fate returns `VALIDATION_ERROR`.
- `setStrawFate` writes `field.strawFate` (`src/farmbench/engine/harvest-logistics.ts:176-193`); probe: `bale` on F-001 persisted to `state.fields[F-001].strawFate`, and a later `graze` call overwrote it when issued in an interactive phase.
- `manage_harvest status` reports each field's straw fate, and the field shape declares the optional `strawFate` key (`src/farmbench/engine/state/field-state.ts:41`).

## What is broken or missing now

- **Straw fate is write-only.** A repository-wide search shows `strawFate` referenced only by the writer (`harvest-logistics.ts:188`), the state type (`field-state.ts:41`) and the status reader (`registry/harvest-logistics.ts:97-101`). No agronomy, nutrient, soil or residue system reads it. `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` applies residue retention from the tillage policy, not from `strawFate`; `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` exports nutrients from yield, not from the straw decision.
- **Consequence:** bale vs. chop vs. graze has no effect on soil N/P/K, residue cover, erosion, compaction, or the next year's yield. The documented "residue and nutrient accounting" does not exist. A second `graze` probe overwrote `bale` without cost or consequence.
- Straw calls are phase-gated like other `manage_harvest` actions (`M/A/E`); a call made after the phase auto-advanced to reflection returned `PHASE_NOT_ALLOWED`. This is expected phase behavior, not a defect, but it means a late_Evening straw decision can be lost if the agent exhausts rounds.

## Exact fixes

1. Consume `field.strawFate` in harvest/night settlement. The smallest correct hook is `src/farmbench/engine/crop-operations.ts#applyCropWorkOrderCompletion` (or the harvest branch of `applyFieldOperationCompletion`): on a harvest completion, apply fate-specific residue retention (bale removes most stover; chop returns a fraction; graze returns manure/N credit) through the existing `src/farmbench/engine/soil.ts#applyNutrientFlux` and residue channels used by tillage policy.
2. Alternatively, add a per-night pass in `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` that reads `field.strawFate` and offsets the nutrient export by a published, bounded fate factor. Return neutral values when the key is absent so standard runs that never set straw fate stay bit-identical.
3. Add agent-visible feedback: include the realized residue/N effect in `manage_harvest action=status` and/or an alert so the agent can verify its straw decision changed something.
