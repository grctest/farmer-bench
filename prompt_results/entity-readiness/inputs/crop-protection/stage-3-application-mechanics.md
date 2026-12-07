# Stage 3 — Application mechanics

Goal: spraying respects label, PHI/REI/buffer and resistance while debiting inventory.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Public tool | `spray_field` (`registry/field-work.ts:349-447`) | source-verified |
| Work-order creation | `tools/registry-work-orders.ts:1790` `createSprayWorkOrder` | source-verified |
| Product must be crop_protection per L | `registry-work-orders.ts:1802-1820` | source-verified |
| Rate required, finite, positive | `registry-work-orders.ts:1821-1836` | source-verified |
| Max-rate hard block | `registry/field-work.ts:405-421` `LABEL_RATE_EXCEEDED` | source-verified |
| Inventory gate (QUEUED if short) | `registry-work-orders.ts:1990-2012` | source-verified |
| Expired stock gate | `registry-work-orders.ts:2013-2026` | source-verified |
| Duplicate spray block | `registry/field-work.ts:422-442` `DUPLICATE_SPRAY` | source-verified |
| Drift risk gate | `registry/field-work.ts:373-398` | source-verified |
| Threshold/resistance gate | `registry/field-work.ts:400-403` | source-verified |
| Completion consumes inventory | `engine/crop-operations.ts:800-919` `applySprayWorkOrderCore` | source-verified |
| Public completion wrapper | `engine/crop-operations.ts:1277` `applySprayWorkOrder` | source-verified |
| Dispatch from completion | `engine/crop-completion.ts:1692` | source-verified |
| Resistance | `engine/application-constraints.ts:1805` `resistanceFactorAfterSpray`; used `engine/pests.ts:1218`, `engine/agronomy.ts:663`, `:714` | source-verified |
| REI stamp | `crop-operations.ts:1042-1084` | source-verified |
| Plant-back / carryover | `crop-operations.ts:928-938`, `:1085-1112` | source-verified |

## Trace

`spray_field` validates category/unit/rate/label/duplicate/drift/threshold, then `createSprayWorkOrder` reserves inventory and books a work order (queued if short, with `order_input` recovery). On completion, `applySprayWorkOrderCore` consumes `L` lots, posts the crop-protection/inventory ledger, and stamps REI, plant-back, carryover, resistance and damage from persisted field state.

## Assessment

The application is real, inventory-backed and consequential. Stage verdict: **fully functional** (label compliance caveats in stage 4).
