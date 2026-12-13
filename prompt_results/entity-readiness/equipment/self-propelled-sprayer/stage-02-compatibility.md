# Stage 2 - Work enabled and compatibility

Verdict: **Fully functional for the gates**; the efficacy/consumption seam has one Low gap (SP-10).

## Claim under test

The machine carries `spray` and `transport_machine`; a spray work order requires
`sprayer_applicator` plus `wps_handler` before binding; a pass changes crop-protection state;
label/PHI/REI and bee hazard are consumed; an unqualified order queues with an actionable path.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `spray` and `transport_machine` capabilities | catalog row; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Spray requires `sprayer_applicator` | `src/farmbench/tools/registry-work-order-activation.ts` 369-376 (`NOT_CERTIFIED`, `required: 'sprayer_applicator'`) | source-verified |
| Spray requires WPS handling | same 377-397 (`evaluateWorkSafety({task:'pesticide_handling'})` -> `REGULATORY_BLOCK`) | source-verified |
| Unqualified order queues | work-order activation returns the block with the enabling path; the order stays `queued` | source-verified |
| Label max rate | `src/farmbench/tools/registry/field-work.ts` 422-438 (`labelRateExceeded`, `LABEL_RATE_EXCEEDED`) | source-verified |
| PHI/REI/plant-back/buffer are hard gates | `field-work.ts` tool description 374: "PHI/REI/plant-back/buffer are hard gates derived from field state"; derived gates in the `spray_field` handler | source-verified |
| Bee/pollinator hazard consumed | `field-work.ts` 374: standard label mode prices pollinator/bee exposure as a violation and efficacy cut; `strict` hard-blocks (`LABEL_VIOLATION`) | source-verified |
| Drift gate live | `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` (43-70), `#DRIFT_RISK_TOLERANCE` (33); consumed at `field-work.ts` 391-410 (`PRECONDITION_FAILED` with `get_drift_risk`) | source-verified |
| Pass changes crop-protection state | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; completion keyed by order id | source-verified |
| Sprayer hygiene gates | `src/farmbench/engine/sprayer-hygiene.ts`; `manage_sprayer` tool | source-verified |

## Finding SP-10 (Low) - over-application posts cash waste but does not draw the extra chemical from inventory

In `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1281-1313) an overdue
sprayer computes `extraL` and posts `wasteCents` as a `crop_protection` debit / `cash` credit. It
does not consume the extra litres from the product inventory lot, so the chemical actually applied
and the inventory ledger diverge (the cost is modelled, the quantity is not).

Fix: debit the extra litres from inventory (or explicitly document the cash-only model).

Positive regression: an overdue pass reduces the product lot by `rate + extraL`. Negative
regression: a calibrated pass consumes only the planned litres.

## Notes

A spray order with no qualified applicator is not silently run: activation returns
`NOT_CERTIFIED`/`REGULATORY_BLOCK` and the order remains queued until a certified spray hand is
assigned via `manage_workforce`.
