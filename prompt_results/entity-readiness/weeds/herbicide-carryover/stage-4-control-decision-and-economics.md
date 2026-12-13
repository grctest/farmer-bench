# Stage 4 - Control decision and economics

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Ladder | Published costs | weeder 800c/ac 0.4h; hoe 1,400c/ac 0.6h; herbicide 2,800c/ac 0.1h | `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` (1620-1630) |
| Catalog | Catalog-first pricing | `WEED_LADDER_CATALOG_ROW`, `weedToolEconomics` | `application-constraints.ts` (1670-1680, 1703-1713) |
| Decision | Legal, stage-appropriate | `weedToolDecision` rejects hoe on non-row crops and mechanical control of large weeds | `application-constraints.ts#weedToolDecision` (911-968) |
| Live caller | Completion path uses it | `crop-operations.ts` (1667-1669); `spatial-nutrients-spray-health.ts` (757) | same |
| Work order | Real order, real charge | `start_work_order` (`scheduler.ts` 340); `weedCompletionCharges` charges the resolved tool once | `src/farmbench/tools/registry-work-orders.ts` (1003-1060); `agronomy.ts` (774-815) |
| Chemistry cost | Herbicide raises carryover | Full-rate spray adds 0.25 plus 0.1 when under-dosed | `crop-operations.ts` (1158-1163) |

## Trace

The agent chooses a tool from the scouting ladder, starts a work order, the order binds an implement, and completion applies seedbank control and posts the published charge. Choosing herbicide trades a stronger immediate kill against a higher carryover, which then gates the next planting and trims yield - a real economic choice.

## Findings

None.
