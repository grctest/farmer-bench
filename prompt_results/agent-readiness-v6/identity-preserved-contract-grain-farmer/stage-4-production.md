# Stage 4 - Production

Planting under a contract with real seed-lot provenance, staged nitrogen, malting N guidance, spraying and sprayer cleanout. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `plant_field`, `fertilise_field`, `get_malting_n_guidance`, `spray_field`, `manage_sprayer` registered once | `src/farmbench/tools/registry/field-work.ts`; `src/farmbench/tools/registry/observability.ts:2141`; `src/farmbench/tools/registry/sprayer-hygiene.ts:48` | source-verified | Pass |
| Contract-linked planting | Planting resolves the programme from `contractId` via `programmeIdForContract`, then checks `seedSkuGateMet` for the SKU; a non-approved SKU is blocked with the programme context | `src/farmbench/tools/registry-work-order-planting.ts:1255,1262`; `src/farmbench/engine/specialty-contracts.ts#programmeIdForContract`, `#seedSkuGateMet` | source-verified | Pass |
| Activation re-check | Work-order activation repeats the seed-SKU gate, so a queued order cannot become runnable with a bad SKU | `src/farmbench/tools/registry-work-order-activation.ts:678-679` | source-verified | Pass |
| Queued vs bound | A planting order is a proposal until resources bind, or activates immediately with `requireRunnable`; pending results carry `activate_work_order` | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Pass |
| Nitrogen | Fertiliser settles through the nutrient path; protein guidance comes from `get_malting_n_guidance` (read-only) and the persisted harvest protein is what settlement reads | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`; `observability.ts:2141` | source-verified | Pass |
| Label gates | Spray tickets are checked by `applySprayLabelChecks`; strict mode adds stage, pollinator, rate, RUP, wind, drift, rainfast and inversion blocks | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#STRICT_BLOCKING_LABEL_REASONS` | source-verified | Pass |
| Spray cleanout | `manage_sprayer` supports `register`, `clean` and `status`; cleanout evidence is persisted and later read by the specialty gates | `sprayer-hygiene.ts:48`; `src/farmbench/engine/specialty-contracts.ts#cleanoutEvidenceStatus` | source-verified | Pass |
| Completion | Crop work-order completion writes stand, quality and protein inputs | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | Pass |
| Rejections | Bad SKU, label block and sprayer state are specific non-destructive codes | `registry-work-order-planting.ts`; `work-order-label-checks.ts` | source-verified | Pass |

## Notes

- The seed-SKU gate is checked both at planting and at activation (source-verified), closing the queued-order bypass.
- Cleanout evidence is state-backed; the settlement path reads it through `cleanoutEvidenceStatus`, not from caller hours (source-verified; caller cleanout hours are echoed as ignored at settlement).
