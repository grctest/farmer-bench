# Stage 4 - Control decision and economics

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Ladder | Published costs | weeder 800c/ac 0.4h; hoe 1,400c/ac 0.6h; herbicide 2,800c/ac 0.1h | `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` (1620-1630) |
| Catalog | Catalog-first pricing | `weedToolEconomics` prefers the ladder row | `application-constraints.ts` (1703-1713) |
| Decision | Legal, stage-appropriate | `weedToolDecision` rejects hoe on non-row crops and steel on large weeds, with efficacy bands | `application-constraints.ts#weedToolDecision` (911-968) |
| Live caller | Completion path | `crop-operations.ts` (1667-1669); `spatial-nutrients-spray-health.ts` (757) | same |
| Work order | Real order and charge | `start_work_order` (`scheduler.ts` 340); `weedCompletionCharges` charges once | `src/farmbench/tools/registry-work-orders.ts` (1003-1060); `agronomy.ts` (774-815) |
| Ladder advisory | Agent can compare costs | `scout_field` returns cost-ordered tools with cost, labour and chemical flag | `src/farmbench/tools/registry/field-work.ts` (995-1009) |
| Resistance cost | Chemistry has a long-run price | Same-mode passes accrue resistance that reduces later efficacy | `application-constraints.ts` (1805-1826); `agronomy.ts` (620-730) |

## Trace

Scout ladder -> choose tool -> `start_work_order` -> implement binding -> completion applies seedbank/quality effects and posts the ladder charge once. The agent's trade-off is explicit: herbicide is the most expensive and most effective but accrues resistance and carryover; steel is cheap but stage-limited.

## Findings

None.
