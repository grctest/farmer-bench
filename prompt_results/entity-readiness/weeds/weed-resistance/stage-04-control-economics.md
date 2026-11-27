# Stage 4 — Control decision and economics — `weed-resistance`

The weed-tool ladder decision is live at completion and mechanical passes both control weeds and relieve resistance. The published herbicide tier is not charged by a weed work order, and the charge path resolves the implement differently from the completion path, so the economic ladder and the resistance ladder disagree.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `WEED_TOOL_ECONOMICS` 800/1,400/2,800¢ per acre | source-verified | PASS | src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1333-1343 |
| `weedToolDecision` gate at completion | source-verified | PASS | src/farmbench/engine/crop-operations.ts:1281-1284 |
| Mechanical weed pass grants 0.1 resistance relief | source-verified | PASS | src/farmbench/engine/agronomy.ts#MECHANICAL_RESISTANCE_RELIEF_PER_PASS:278, :298-309 |
| `weedToolForOrder` returns only weeder/hoe; herbicide tier unreachable | source-verified | FINDING (High) | src/farmbench/engine/application-constraints.ts#weedToolForOrder:807-832 |
| Charge tool from raw `configuredAttachmentId` vs completion from owned fleet | source-verified | FINDING (High) | src/farmbench/engine/agronomy.ts:357-362 vs crop-operations.ts:1281-1284 |
| Chemical passes priced from catalog product × caller rate | source-verified | FINDING (Medium) | src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1348-1383, :1493 |

## Full trace

- **Public tool/action + exact schema.** `start_work_order` (`operation:'weed'`, `tool`/`implement_id`), `activate_work_order`, `spray_field` (field/product/rate + `tankMixIds`). Keys present in fallback JSON and `REQUIRED_TOOL_ARGS:281-285`.
- **Registration and availability predicate.** Single, provider-visible, M/A/E.
- **Handler.** Activation gate rejects oversize/non-row hoeing (`registry-work-order-activation.ts:843-899`); completion applies `weedToolDecision` and `mechanicalSeedbankAfter` (`crop-operations.ts:1277-1335`); `fieldMoaResistance` grants relief.
- **Engine mutation.** Seedbank and resistance move; ladder cost posts once per completion.
- **Scheduler/Night caller.** Scheduler completes orders; `weedCompletionCharges` posts on the completion tick (agronomy.ts:1509-1526).
- **Persisted state and invariants.** `field.weedSeedbank`, work-order `modeOfAction`, ledger memo dedupe.
- **Observation/alert.** `weedControl.nextEnablingTool` names `start_work_order`/`activate_work_order`; no cost quote.
- **Ledger/NAV settlement.** `weedPassChargeCents` → `settleAgronomyCharges` → cash (agronomy.ts:1520-1526).
- **Exact source symbols.** application-constraints.ts:721, :1333, :807, :1351; crop-operations.ts:1277-1335; agronomy.ts:278, :298-309, :342-366, :1509-1526; registry-work-orders.ts#createSprayWorkOrder:1337.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled PARTIAL. Repeatable PASS.

## Stage verdict

**Partially functional** — mechanical ladder is priced and resistance-relieving; chemical tier economics is not the posting authority.
