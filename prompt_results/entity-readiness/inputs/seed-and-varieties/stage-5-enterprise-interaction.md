# Stage 5: Interaction with the enterprise

Entities `seed-*` / variety ids. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Variety reaches stand | `varietyId`, `varietyYieldFactor` and `varietyGddTarget` are persisted into the stand and its yield potential (`src/farmbench/tools/registry-work-order-planting.ts:756-771`; `src/farmbench/engine/crop-completion.ts:1031-1116`). | source-verified |
| Population reaches yield | `populationFactor` enters `yieldPotential` (`src/farmbench/engine/crop-completion.ts:1116`; `src/farmbench/engine/yield.ts`). | source-verified |
| Traits alter stress | Variety drought tolerance scales water sensitivity and disease resistance scales pest stress (`src/farmbench/engine/crop-completion.ts` variety-trait block; `src/farmbench/engine/phenology.ts#sensitivitiesForCrop`). | source-verified |
| Dependent reads | Field status reads the persisted stand, not the planting request (`src/farmbench/engine/observe-views.ts`). | source-verified |
| Seed quality | Lot germination/vigor/purity feed `seedQuality` at completion (`src/farmbench/engine/crop-completion.ts:900-950`). | source-verified |

## Trace

- Public tools: `plant_field`, `get_field_status`, `get_crop_guide`.
- Engine mutation: `createCropStand` (`src/farmbench/engine/crop-completion.ts:1116`).
- Scheduler/Night caller: scheduler completion; agronomy growth pass.
- Persisted state: `CropStand`.
- Observation: stand view.

## Findings

None at this stage. Seed and variety choices reach persisted crop state that dependent reads consume.

## Stage verdict

**Pass.**
