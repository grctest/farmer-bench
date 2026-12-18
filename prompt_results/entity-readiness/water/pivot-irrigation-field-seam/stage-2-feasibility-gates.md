# Stage 2 — Feasibility gates (pivot seam)

Verdict: **Partially functional** [source-verified]. All four required gates fire before any soil/ledger write, using the state-derived clock; the shared gate nevertheless commits normalized water state on a successful order creation (SEAM-01).

Claim under test: `checkIrrigationFeasibility` rejects no-right, winter burst, saturated soil and bare-below-wilting before any soil or ledger write, using the state-derived clock.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | Pass | `irrigate_field` (order 15.1, field-work.ts:467-489), `schedule_irrigation` (146.5, crop-animal-expansion.ts:291-345), `schedule_fertigation` (147, 347+) all route creation through `assertIrrigationOrderGates`. Required args for `irrigate_field` are `['field_id','fieldId']` + `['mm','depthMm','depth_mm']` (`tools/registry.ts:520-523`); `acres` is in the generated alias set (`input-schema-fallbacks.ts:366`). |
| Reachable | Pass | Phase `M/A/E`, domain `field_work`, no prerequisite/available/placeholder predicates; capacity, inventory and cash gates live in the handler. `mm` bounded to max 100 per order by description; `checkIrrigationFeasibility` throws on non-finite/non-positive depth or acres off the field (`water-rights.ts:721-730`). |
| Executed | Pass | `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:26-137`) runs failed-asset gate (`IRRIGATION_ASSET_FAILED` for failed well/pump), then feasibility, then setback/growth-escalation. Codes: `PIPE_BURST_ACTIVE` via `applyBurstFromField`, `NO_WATER_RIGHT`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED` (`water-rights.ts:703-714, 733-848`). Clock is `state.clock.yearIndex/day`; drought is `droughtSeverityForState(state)` (gates.ts:71-74). |
| Effective | Pass | Every rejection returns before the soil block and before any ledger write: no `usedMl`, no `irrigationEvents`, no `cash` change. A saturated field (`waterMm >= fieldCapacityMm`) and a bare field below wilting point with no `cropStand` are refused (water-rights.ts:768-796). Winter burst is a physical stamp gate, not a caller label (733-748). |
| Observable / recoverable | Pass | Typed codes map to `WATER_REJECTION_SENTENCES` and an enabling tool (`observe-alerts.ts:3313-3345`); `fieldDecisionProjection.waterService` probes the real gate at 1 mm and publishes `nextRejectionCode`, `nextRejectionReason`, `enablingTool` (3821-3881). `WELL_CAPACITY_EXCEEDED` returns `suggestedMm`, `remedies` and `enablingTool: irrigate_field` (water-rights.ts:834-847). |
| Settled / durable | **Partial** | On rejection the gate returns the original `state` — discarded normalized water (gates.ts:76-78). On success it commits `water: feasibility.water` (gates.ts:129), i.e. a normalized and possibly lazily-created right/well is written at *order-creation* time. This is SEAM-01. |
| Repeatable / economical | Pass (technical) | Re-scheduling a rejected order is non-destructive; a successful schedule is idempotent through the dispatcher's content-hash key. Economics not probed. |

## Complete trace

- **Public tool / action / schema:** `irrigate_field` (`fieldId`, `mm`, optional `machine_id`/`operator`, zone scope), `schedule_irrigation` (`fieldId`), `schedule_fertigation` (`fieldId`, `mm`). Registration orders 15.1 / 146.5 / 147, domain `field_work`, phase `M/A/E`.
- **Registration / availability:** `TOOL_REGISTRY`/`availableToolsForState` as above; `assertIrrigationOrderGates` is re-exported by `field-work.ts:114` and imported by `crop-animal-expansion.ts:66` so every irrigation-order path shares the gate.
- **Handler:** `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:26-137`) → `checkIrrigationFeasibility` (`water-rights.ts:718-859`) → `ensureFieldWater` (`water-rights.ts:257-293`) → `fieldWaterSetbackCheck` (`1456+`).
- **Engine mutation:** none on rejection; on success commits `feasibility.water` (SEAM-01) and optionally `recordViolation(... community_complaint)` on a third setback breach (gates.ts:115-121).
- **Scheduler / Night caller:** none at gate time; completion later flows through scheduler → `applyIrrigateCompletion` (Stage 4).
- **Persisted state / invariants:** the committed `water` seam on success; right/well invariants enforced by `assertWater`. Soil water and the ledger are untouched by the gate.
- **Observation / alert:** `waterService.nextRejectionCode`/`nextRejectionReason`/`enablingTool`; `get_water_status` (`water.ts:117`) and `get_field_status` `fieldWaterBudget`.
- **Ledger / NAV settlement:** none at gate time. A lazily-created default right subsequently counts once in `scoring.ts#waterRightCapitalCents` (see Stage 5).
- **Exact source symbols:** `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#ensureFieldWater`, `#normalizeWater`, `#applyBurstFromField`, `#fieldWaterSetbackCheck`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `src/farmbench/engine/observe-alerts.ts#WATER_REJECTION_SENTENCES`, `#fieldDecisionProjection`.
- **Evidence class:** source-verified (no runtime probe).

## Stage note

The prior report's sentence "a rejected order can still leave new water state behind" is **not** true of current source: the rejection branch returns the untouched `state`. The live caveat is narrower — the *successful* order-time gate commits the `water` object that the feasibility check produced (normalization + lazy right/well creation). Tracked as SEAM-01 (Medium).
