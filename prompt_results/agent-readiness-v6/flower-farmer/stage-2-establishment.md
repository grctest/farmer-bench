# Stage 2 — Establishment (seed/plugs → stand)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `order_input`, `raise_transplants`, `plant_transplants`, `plant_field` registered | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Reachable | Pass | flower ids are catalog crops; transplant entries exist for both ids | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS:51-60` |
| Executed | Partial | planting routes through a work order then `applyCropWorkOrderCompletion` | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Effective | Partial | `createCropStand` seeds `flowerCutting` from the catalog cutting plan | `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/flower-contract.ts#createFlowerCuttingState` |
| Observable/recoverable | Pass | missing cooler/cut-plan rejections carry enabling tools | `src/farmbench/engine/flower-enterprise.ts:697` |
| Settled/durable | Pass | stand + cut ledger persisted; invariants require a cut ledger on every flower stand | `src/farmbench/engine/state/invariants.ts:1033-1070` |
| Repeatable/economical | Not verifiable | seed cost/population are catalog estimates | `src/farmbench/catalog/seed-populations.ts:168-176` |

## Trace
- **Tool/schema:** planting order carries crop id, acres and method; transplant batch tools carry cell/capacity args.
- **Registration/availability:** both flower ids appear in `CROP_IDS` and in `TRANSPLANT_CROPS`; no flower-specific preset tool is required.
- **Handler:** `createPlantingWorkOrder` builds the work order; completion calls `applyCropWorkOrderCompletion` → `applyCropWorkOrderCompletion` stand creation.
- **Engine mutation:** `createCropStand` builds the stand; `createFlowerCuttingState` rejects a non-positive cut count or empty window list (`flower-contract.ts:162-185`).
- **Scheduler/Night caller:** the planting work order is scheduled through `runScheduler`.
- **Persisted state/invariants:** `flowerCutting` is validated (`assertStateInvariants`).
- **Observation/alert:** cut-plan validity surfaces through the crop guide.
- **Ledger/NAV:** seed/plug purchase posts through the input market.
- **Source symbol:** `src/farmbench/engine/phenology.ts#createCropStand`.

## Stage verdict
**Partially functional.** Establishment works for both flower ids, but the cut stand is only as good as the catalog cutting plan; there is no flower-specific establishment preset and the economic result is unprobed.
