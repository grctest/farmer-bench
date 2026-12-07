# Stage 6 — Observation and alerts

Goal: status/scouting tools disclose inventory, rate, window and next enabling tool.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Label list read | `registry/w3-read-tools.ts:236-240` | source-verified |
| Field status alerts (weed/resistance/carryover) | `lat.md/crops.md:15`; `application-constraints.ts#weedStageFromSeedbank`, `registry/field-work-resistance.ts#sprayResistanceDecision` | doc + source existence |
| Scout tool | `scout_field` (`lat.md/crops.md:15`) | doc |
| Spray window alerts | `engine/pests.ts#cropSprayWindowAlert` (`lat.md/crops.md:45`) | doc + source existence |
| REI remaining | `engine/observe.ts:380-395` | source-verified |
| Drift risk read | `get_drift_risk` (enabling tool in refusal) | source-verified (name) |

## Trace

Refusals name enabling tools (`get_drift_risk`, `spray_field`, `order_input`), field status publishes resistance/carryover alerts, and observation reports remaining REI. Inventory of a chemical is visible through storage/inventory reads.

## Assessment

Discovery is reasonably strong. Stage verdict: **fully functional**.
