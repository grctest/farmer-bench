# Stage 6: Label gates — sprayer-hygiene farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Rate/crop/stage/drift/buffer/wind/REI/PHI/plant-back/resistance checks, blocking reasons, advisory violations, inventory reservation and completion settlement, whole-field versus zoned parity.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `spray_field` (`field_work`, `M/A/E`) routed to `createSprayWorkOrder` (`tools/registry/field-work.ts:151,195`) | source-verified |
| Provider schema / aliases | `spray_field` fallback includes `rateLPerAcre`, `rate_l_ac`, `uncleanOverride`, `bufferM`, `windMs`, `zoneIds`, `tankMixIds`, `expiredStockOverride`, `operatorId`; `product` and bare `rate` aliases are read at `registry-work-orders.ts:1422,1445` but absent from fallback | source-verified |
| Dispatcher validation | Product must be `crop_protection` priced per `L` (`:1429-1441`); rate finite positive; setup bounds (`:1527-1549`); tank mix ≤4 (`:1550-1565`) | source-verified |
| Handler | `tools/registry-work-orders.ts#createSprayWorkOrder` (1411-1754) | source-verified |
| Engine mutation | `engine/application-constraints.ts#checkApplicationLabel` (343), `#CROP_PROTECTION_LABELS` (518), `#CROP_STAGE_LADDER` (616), `#resistanceFactorAfterSpray` (1527), `RESISTANCE_SAME_MODE_TRIP=2` (1516) | source-verified |
| Scheduler / Night caller | `crop-completion.ts:2662` calls `applySprayWorkOrder` on completion; activation via `activateOperationWorkOrder` | source-verified |
| Persisted state / invariants | `checkStandardSprayBlocks` refuses `BLOCKING_LABEL_REASONS` (`PHI,REI,PLANT_BACK,BUFFER,CROP_UNLABELED`) at `:1645-1664`; zone path at `:1617-1642`; `applySprayLabelChecks` records all other cuts once through `recordViolation` (`work-order-label-checks.ts:194-213`) | source-verified |
| Observation / alert | `warnings` returned in tool data (`:1731`); `get_crop_protection_label` read tool publishes the table | source-verified |
| Ledger / NAV / scoring | Inventory reserved from `state.inventory` lots at `:1567-1589`; expired-stock override posts a priced violation at completion (`crop-operations.ts:925-953`) | source-verified |

## Positive path

A label-clean spray books inventory, activates with a certified applicator, and at completion writes residue, rate, REI/plant-back stamps, drift complaints and efficacy into field state; PHI/quality gates then apply at harvest and every sale outlet through the shared grade/quality helpers.

## Negative / guard path

`BLOCKING_LABEL_REASONS` refuse before booking with `code:'LABEL_VIOLATION'` and per-zone detail; off-label rates, wind and pollinator hazards are advisory violations priced at Night inspection, not silent. Insufficient inventory returns `QUEUED` with `enablingTool:'order_input'`; later activation failure leaves the order queued rather than charging.

## Exact source citations

- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#checkZoneSprayBlocks`, `#checkStandardSprayBlocks`, `#BLOCKING_LABEL_REASONS`, `#isBlockingLabelReason`
- `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **L-36-7 (Low):** `createSprayWorkOrder` accepts `product` and bare `rate` aliases that the generated `spray_field` fallback schema does not list, so a provider using those aliases is rejected at validation before reaching the handler.
- **M-36-4 (Medium, see stage 3):** the completion path passes no `machineId` to `recordContamination` or `sprayEfficacyMultiplier`, so a cleaned machine still inherits the field-level debit created by an earlier override.
