# Stage 4 - Control decision and economics

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Ladder | Published costs | weeder 800c/ac 0.4h; hoe 1,400c/ac 0.6h; herbicide 2,800c/ac 0.1h | `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` (1620-1630) |
| Catalog | Ladder row catalog-first | `WEED_LADDER_CATALOG_ROW`, `weedToolEconomics` prefers the catalog row | `application-constraints.ts` (1670-1680, 1703-1713) |
| Decision | Legal, stage-appropriate tool | `weedToolDecision` rejects hoe on non-row crops (`HOE_NON_ROW_CROP`) and mechanical control of large weeds (`WEED_TOO_LARGE_FOR_MECHANICAL`), with efficacy bands | `application-constraints.ts#weedToolDecision` (911-968) |
| Live caller | Completion path | Called with the resolved tool, stage and crop at weed completion | `src/farmbench/tools/registry/field-work.ts` (23-24); `src/farmbench/engine/crop-operations.ts` (1666-1669); `src/farmbench/engine/spatial-nutrients-spray-health.ts` (757) |
| Work order | Real order, real charge | `start_work_order` (`scheduler.ts` 340) creates the order; completion charges from the resolved implement | `src/farmbench/tools/registry-work-orders.ts` (1003-1060, 1098); `agronomy.ts#weedCompletionCharges` (774-815) |
| Charge dedupe | No double billing | `ledgerRecordsWeedOrder` skips already-charged orders | `agronomy.ts` (784-786) |
| Advisories | Ladder exposed to agent | `scout_field` returns the cost-ordered ladder with cost, labour and chemical flag | `field-work.ts` (995-1009) |

## Trace

`scout_field` -> ladder advisory -> agent chooses `start_work_order` with a tool -> activation binds the implement -> completion applies `mechanicalSeedbankAfter` / spray kernel and posts `weedPassChargeCents` once. The decision function is a live production caller, not an advisory: it gates hoe/weeder validity and the efficacy multiplier used by the seedbank update.

## Findings

None.

## Regression scenarios

- Positive: hoe on a medium weed in a row crop -> allowed with efficacy 1 and the 1,400c/ac charge posted once.
- Negative: hoe on a broadcast crop -> `HOE_NON_ROW_CROP`, no order completion and no charge.
