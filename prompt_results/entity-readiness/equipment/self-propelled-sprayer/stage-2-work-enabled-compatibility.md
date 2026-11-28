# Stage 2 — Work enabled and compatibility — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `spray` and `transport_machine` capabilities in catalog | `catalog/data/equipment.json` |
| source-verified: configuration binds spray-capable work | `engine/machinery.ts#checkMachineConfigure:701` |
| source-verified: applicator certification and label/PHI/REI/bee gates | `engine/compliance-trade.ts`; `engine/crop-operations.ts:577` |
| source-verified: spray pass changes crop_protection state | `engine/machinery-system.ts:1011-1062` |

## Trace

`configure_machine` binds the sprayer only to spray-capable work via `checkMachineConfigure`; a spray work order requires the operator certification gates (`sprayer_applicator` plus `wps_handler`) before binding, and an order without a qualified applicator queues with an actionable path. Label/PHI/REI and bee-hazard conditions are consumed from persisted compliance state rather than ignored, and a spray pass changes `crop_protection`. A blocked pass fails safe with no chemical applied. Evidence class: **source-verified**; no dispatcher probe.
