# Stage 7 — Failure modes and recovery

Result: **partially functional**. Gates: E pass · R pass · X pass · F pass · O pass · S pass · P pass (S clarity reduced by CP-2; see note). Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Insufficient inventory → `QUEUED` with `enablingTool: order_input`, no debit | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (2152–2180) | source-verified |
| Insufficient cash → `INSUFFICIENT_FUNDS`/`COD_REQUIRED`, no posting | `src/farmbench/engine/input-market.ts#placeInputOrder` (840–849); `inputs.ts` (419–428) | source-verified |
| Out-of-window / PHI / REI / plant-back / buffer → `LABEL_VIOLATION` with reasons | `work-order-label-checks.ts#checkStandardSprayBlocks` (484–500); `field-work.ts` (385–415) | source-verified |
| Wrong crop → `CROP_UNLABELED`; wrong unit → `VALIDATION_ERROR` (per-L only) | `work-order-label-checks.ts` (339–347); `registry-work-orders.ts` (1970–1982) | source-verified |
| Caller-forged rate → specific `LABEL_RATE_EXCEEDED` only for `rateLPerAcre`; `rate_l_ac` gets `LABEL_VIOLATION` | `field-work.ts` (422–439); `registry-work-orders.ts` (1983–1988, 2233–2252) | source-verified |
| Duplicate application → `DUPLICATE_SPRAY` within 7 days | `application-constraints.ts#DUPLICATE_SPRAY` / `#DUPLICATE_SPRAY_WINDOW_DAYS` (1138–1140); `field-work.ts` (440–460) | source-verified |
| Incomplete strict ticket → `INCOMPLETE_TICKET` registered and emitted | `tool-codes.ts` (667, 906); `registry-work-orders.ts` (2098–2109); `spray-ticket-terms.ts#INCOMPLETE_TICKET` (119, 154) | source-verified |
| Rejections are non-destructive (return original `state`) | all refusal branches in the handlers above | source-verified |
| Expired-stock override is self-approved | `registry-work-orders.ts` (2076–2078, 2181–2194); `work-order-label-checks.ts` (231–233) | source-verified |

## Enumerated cases, source shape and recovery

| Case | Result code | Non-destructive? | Recovery / enabling tool |
|---|---|---|---|
| Insufficient inventory | `QUEUED` (`INSUFFICIENT_INVENTORY`) | yes — no order, no debit | `order_input`, then `activate_work_order` |
| Insufficient cash | `INSUFFICIENT_FUNDS` / `COD_REQUIRED` | yes — unchanged `state` | earn cash or improve standing; retry `order_input` |
| Out-of-window / PHI / REI / plant-back / buffer | `LABEL_VIOLATION` with `blocks[]` (legal-mirror reasons) | yes | `advance_one_day`; `scout_field`; re-check `get_crop_protection_label` |
| Wrong crop | `CROP_UNLABELED` (zone path) or `VALIDATION_ERROR` (growth stage mismatch) | yes | choose a labelled crop/product pair |
| Wrong unit | `VALIDATION_ERROR` — spray requires a crop-protection product priced per L | yes | use a per-litre SKU |
| Caller-forged over-rate | `LABEL_RATE_EXCEEDED` via `rateLPerAcre`; `LABEL_VIOLATION` via `rate_l_ac`/`rateLPerAc`/`rate` (CP-1) | yes | pass a rate within `CROP_PROTECTION_LABELS[id].maxRateLPerAcre` |
| Duplicate within 7 days | `DUPLICATE_SPRAY` | yes | wait past the window or use a different product |
| Incomplete strict ticket | `INCOMPLETE_TICKET` with `missing[]`, `enablingTool`, `advice` | yes | supply the missing ticket fields |
| Expired stock | `EXPIRED_STOCK` unless `expiredStockOverride: true` (CP-2) | yes on refusal | rotate stock or pass the override — **no state-backed supervisor check** |
| Empty/unknown field or product | `UNKNOWN_FIELD` / `UNKNOWN_ID` | yes | `get_fields` / `get_inventory` |

## Complete trace

- **Public tool/action and exact schema:** all refusals surface through `spray_field`, `order_input`, `activate_work_order` and their read companions; codes are in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` / `#DOMAIN_REJECTION_CODES`, with `toolStatusForCode` mapping to `rejected`/`queued`.
- **Registration and availability:** single registration per tool (`TOOL_BY_NAME` duplicate guard), no shadow handlers; `maybeActivateCropWorkOrder` keeps a proposal with `workOrderId`, `workOrderStatus`, `enablingTool: activate_work_order` when resources cannot bind (`lat.md/tool-domains.md#Work-order tools`).
- **Handler:** each validation branch returns `{ state, code, data }` with the unchanged state before any mutation; `reservedInventoryQuantity` prevents double-reservation across queued orders.
- **Engine mutation:** only successful paths reach `createOperationWorkOrder` and later `applySprayWorkOrderCore`; rejected paths post nothing.
- **Scheduler/Night caller:** queued proposals become runnable through `activateOperationWorkOrder`, which re-derives machine capability and rebuilds legal context through `sprayLegalContextWithBuffer` so a caller-supplied plant-back interval or seed cannot relax a persisted stamp (`lat.md/tool-plumbing.md#Work-order variants`).
- **Persisted state and invariants:** on success, `state.workOrders`, `state.inventory`, `state.ledger`, field stamps; on failure, none. `assertStateInvariants` runs after commit.
- **Observation/alert:** each refusal includes a specific `reason`, `enablingTool`, and often `actualStage`, `missing`, `blocks`, `requiredDays`/`elapsedDays`; `noticeEnablingTool` normalizes hints.
- **Ledger/NAV settlement:** no posting on rejection; no partial cash or inventory movement.
- **Exact source symbols:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/tool-codes.ts`; `src/farmbench/engine/application-constraints.ts#DUPLICATE_SPRAY`.
- **Evidence class:** source-verified.

## Why S is qualified

`INCOMPLETE_TICKET` and `LABEL_RATE_EXCEEDED` are now registered (prior PRO-1/PRO-2 resolved). The remaining settlement-side concern is CP-2: the expired-stock bypass is a caller self-attestation rather than a state-backed supervisor decision, so the compliance record is weaker than the tool description claims.
