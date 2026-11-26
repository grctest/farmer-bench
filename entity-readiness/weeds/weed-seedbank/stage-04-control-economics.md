# Stage 4 — Control decision and economics — `weed-seedbank`

`weedToolDecision` and `WEED_TOOL_ECONOMICS` are live: the decision gates weed-order completion and the weeder/hoe rates are charged once per completed order. The published 2,800¢/ac herbicide tier is never charged by a weed work order, and the charge path resolves the implement differently from the completion path.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `WEED_TOOL_ECONOMICS` = weeder 800¢/0.4h, hoe 1,400¢/0.6h, herbicide 2,800¢/0.1h | source-verified | PASS | src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1333-1343 |
| `weedToolDecision` called at completion | source-verified | PASS | src/farmbench/engine/crop-operations.ts:1281-1284 |
| Ladder cost charged once per completed weed order via ledger memo dedupe | source-verified | PASS | src/farmbench/engine/agronomy.ts#weedCompletionCharges:342-366, :1509-1526 |
| `weedToolForOrder` returns only `weeder`/`hoe`; herbicide tier unreachable for weed orders | source-verified | FINDING (High) | src/farmbench/engine/application-constraints.ts#weedToolForOrder:807-832 |
| Charge tool derived from raw `configuredAttachmentId`, completion tool from owned fleet | source-verified | FINDING (High) | agronomy.ts:357-362 vs application-constraints.ts:816-831 |
| Chemical passes priced from catalog product × caller rate, not the published ladder | source-verified | FINDING (Medium) | src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1348-1383, :1493 |
| `weedLadderCostOrdering` has zero callers | source-verified | FINDING (Low) | grep: definition only at application-constraints.ts:1359 |

## Full trace

- **Public tool/action + exact schema.** `start_work_order` with `operation: 'weed'` and optional `tool`/`implement_id`; schema admits both keys (`input-schema-fallbacks.json#tools.start_work_order`). Chemical alternative is `spray_field` requiring one alternative each for `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAc` (registry.ts#REQUIRED_TOOL_ARGS:281-285).
- **Registration and availability predicate.** `start_work_order` at src/farmbench/tools/registry/scheduler.ts:302-323; `spray_field` at src/farmbench/tools/registry/field-work.ts:134-150; `activate_work_order` at scheduler.ts:328-391. All M/A/E, provider-visible, no weed-state prerequisite.
- **Handler.** `createOperationWorkOrder` (registry-work-orders.ts:227) builds the order; `activate_work_order` applies the weed gate (registry-work-order-activation.ts:843-899); completion applies `weedToolDecision` (crop-operations.ts:1277-1335).
- **Engine mutation.** Allowed pass lowers seedbank via `mechanicalSeedbankAfter` (application-constraints.ts:889); disallowed pass raises it and adds `sprayDamage` (crop-operations.ts:1300-1316).
- **Scheduler/Night caller.** Scheduler completes orders; agronomy `weedCompletionCharges` posts the ladder cost on the completion tick (agronomy.ts:1509-1526).
- **Persisted state and invariants.** `field.weedSeedbank`, `field.sprayDamage`, `ledger.postings` with order id in memo for dedupe.
- **Observation/alert.** `weedControl.nextEnablingTool` names `start_work_order` then `activate_work_order` (observe-views.ts:1722-1726); no cost quote is published in observation.
- **Ledger/NAV settlement.** `weedPassChargeCents` (application-constraints.ts:1351-1356) → `settleAgronomyCharges` → `finance.cashCents` decrement (agronomy.ts:1520-1526).
- **Exact source symbols.** application-constraints.ts#weedToolDecision:721, #WEED_TOOL_ECONOMICS:1333, #weedToolForOrder:807, #weedPassChargeCents:1351, #mechanicalSeedbankAfter:889; crop-operations.ts:1277-1335; agronomy.ts#weedCompletionCharges:342, :1509-1526; registry-work-orders.ts#createOperationWorkOrder:227, #createSprayWorkOrder:1337; registry-work-order-activation.ts:843-899.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL (herbicide tier dead). Observable PARTIAL. Settled PARTIAL. Repeatable PASS.

## Stage verdict

**Partially functional** — steel ladder is priced and settled; chemical ladder economics is not the posting authority.
