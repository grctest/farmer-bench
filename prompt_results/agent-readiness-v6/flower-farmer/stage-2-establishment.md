# Stage 2 — Establishment — cut-flower farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime behavior **not runtime-probed**. Audit control: seed 1 (not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `order_input` | `tools/registry/inputs.ts#inputsToolEntries`, `engine/input-market.ts#placeInputOrder` | `seed-cut_flowers` / `seed-sunflower_flowers` SKUs exist | committed-artifact |
| Exposed | `raise_transplants`, `plant_transplants` | `engine/transplants.ts#TRANSPLANT_CROPS`, `#useTransplantBatch` | both flower ids are supported plug crops (now-fixed HI-04) | source-verified |
| Executed | `plant_field` | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | books a plant work order; activation via `applyCropWorkOrderCompletion` | source-verified |
| Effective | stand creation | `engine/crop-completion.ts#applyFlowerHarvestCompletion`, `engine/flower-contract.ts#createFlowerCuttingState` | annual stand with a persisted `FlowerCuttingState` and valid cut windows | source-verified |
| Reachable | seed gate | `engine/catalog seed-populations.ts#seedRateSeedsPerAcre` | population bands for flower seed SKUs | source-verified |

## Trace

- **Exposed / reachable:** seed SKUs and transplant profiles exist; work orders bind qualified resources rather than silently planting.
- **Executed:** `applyCropWorkOrderCompletion` settles planting and `createFlowerCuttingState` rejects non-positive cut counts or empty window lists (`flower-contract.ts:162`).
- **Effective:** the created stand carries `bunch` yield unit and flowering-stage cutting plan; bushel fields stay zero.
- **Observable / recoverable:** enabling tools returned on refusal; no runtime probe.
- **Settled / durable:** state persists to next tick; not runtime-probed.
- **Repeatable:** a second planting follows the same catalog-driven path.

## Gaps / now-fixed

- **Now-fixed HI-04:** earlier audits said flowers were absent from `TRANSPLANT_CROPS`; current source includes both — do not re-report.
- No flower-specific plug-economics calibration; all flower catalog provenance is `estimate`/`low` (committed-artifact).

## Verdict rationale

Both direct-seed and plug paths are present in source; "partially" reflects uncalibrated provisional economics and no runtime replay.
