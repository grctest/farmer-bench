# Stage 2 — Establishment — cut-flower farmer (v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `order_input` seed/plugs, `raise_transplants`/`plant_transplants`, `plant_field` | `tools/registry/inputs.ts`, `tools/registry/transplants.ts`, `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | M/A/E | source-verified |
| Effective | `TRANSPLANT_CROPS` contains both flower ids | `engine/transplants.ts` | plug/seed establishment | source-verified |
| Executed | `createCropStand`, `applyCropWorkOrderCompletion` | `engine/phenology.ts#createCropStand`, `engine/crop-completion.ts` | stand creation, work-order binding/queue | source-verified |
| Settled | `applyFlowerHarvestCompletion` | `engine/crop-completion.ts` (flower branch) | cut ledger, history | source-verified |

## Trace

Seed/plug inputs arrive the next morning and bind to a planting work order with a qualified machine/operator or queue with an activation path. `TRANSPLANT_CROPS` now includes `cut_flowers` and `sunflower_flowers` (prior HI-04 resolved), and `createCropStand` establishes an annual stand with `flowering`-stage cut windows from the catalog. Caller flower prices/units are ignored in favour of catalog truth. No open finding at this stage.

Finding link: none (see [AUD-01](../findings-and-fixes.md#aud-01--high--the-prompt-premise-is-stale-not-the-source) for the premise correction).

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`. Historical stage analysis above is retained.
