# Stage 3 - Feasibility gates (domestic well)

**Verdict: Partially functional** [source-verified]. Every advertised rejection code exists, is specific and leaves state untouched, and a burst is refused up front through the same gate settlement reads. But four of the seven codes carry no `enablingTool` in their payload, and an order with no irrigation-capable machine is *queued* rather than refused, so the agent is told `phase_capacity` when the real gap is a $120,000 pivot.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | partial | `irrigate_field` has a hand-written closed schema (all fallback keys + zone scope) and required `[field_id|fieldId] x [mm|depthMm|depth_mm]`. `schedule_irrigation` and `schedule_fertigation` are registered but their generated provider schemas strip their functional arguments (DW-03). |
| Reachable | partial | Phase `M/A/E`, no prerequisite. Cash is not needed to book. But delivery requires the `irrigation_pivot` machine (DW-04), and the opening field also has a free implicit right (DW-01). |
| Executed | partial | `assertIrrigationOrderGates` gates the real order and persists normalized water on success. A work order without a capable machine is queued (`queuedReason: phase_capacity`) with no activation path short of buying a pivot (DW-04). |
| Effective | partial | Refusals are real; a successful order reserves nothing until completion, and the settlement re-checks capacity and clamps with a disclosed notice. Stage weight then inflates delivered depth (DW-07). |
| Observable | partial | Codes and data are returned; `WATER_REJECTION_SENTENCES` covers all seven plus `WATER_RIGHT_EXPIRED` in observation. `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `SOIL_SATURATED` and `BELOW_WILTING_POINT` do not carry `enablingTool` in the direct tool payload. |
| Settled | pass | A denied order posts no cash; `applyIrrigateCompletion` returns before the ledger for a burst, a missing right, or zero deliverable depth. |
| Repeatable | partial | The same field can be retried after the cause clears (burst repaired, right bought, day ended); capacity is recomputed on each attempt. The queued-order dead end is not self-clearing. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `irrigate_field` (`field_work.irrigate`, order 15.1, `M/A/E`), hand-written via `schemaWithExtraArgs('irrigate_field', 'field_work', ZONE_SCOPE_PROPERTIES)`. Zone scope: `zoneId`, `zone_id`, `zones`, `zoneIds`, `zone_ids`, `zoneAcres`, `zone_acres`; plus `mm`/`depthMm`/`depth_mm`, `uniformityPct`, `growthStage`, `machine_id`/`operator_id`. `schedule_irrigation` (order 146.5) and `schedule_fertigation` (147) call the same builder. |
| Registration/availability predicate | All admitted in `M/A/E`; no `available()` predicates or prerequisites. |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` -> `assertIrrigationOrderGates(state, createIrrigateWorkOrder(state, args), context)`; `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`. |
| Engine mutation | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` (burst gate `#applyBurstFromField`, `#ensureFieldWater`, soil gates, acreage, remaining right, `#wellCapacityMm` minus today's pumped litres). On success the gate persists `feasibility.water` (normalized rights and any lazily created right/well) into the order state. |
| Scheduler/Night caller | `createIrrigateWorkOrder` -> `maybeActivateCropWorkOrder(..., { requireRunnable: true })` -> `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts`) or `activateOperationWorkOrder`. Completion is settled by `engine/crop-completion.ts#applyIrrigateCompletion`. |
| Persisted state/invariants | `state.water` (rights/wells/events) plus the work order's `effectData` `{kind:'irrigate_field', mm, uniformityPct?, growthStage?}` and `acres`. `assertWater` validates the persisted water. |
| Observation | `fieldDecisionProjection` probes 1 mm through the same feasibility function and maps the first code to `nextRejectionCode`/`nextRejectionReason`/`enablingTool`; `WATER_REJECTION_SENTENCES` supplies the prose. |
| Ledger/NAV settlement | No posting at order time. At completion: utilities debit / cash credit for pumping energy (stage 11). |
| Exact source symbols | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#applyBurstFromField`, `#burstActive`, `#PIPE_BURST_IRRIGATION_CODE`, `#ensureFieldWater`, `#wellCapacityMm`, `#pumpedTodayLitres`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/observe-alerts.ts#WATER_REJECTION_SENTENCES`, `#waterRejectionEnablingTool`. |
| Evidence class | source-verified. |

## Rejection-code matrix (source-verified)

| Code | Trigger in `checkIrrigationFeasibility` | Payload | Actionable next tool in payload |
|---|---|---|---|
| `PIPE_BURST_ACTIVE` | persisted `burstUntilDay` still > now | `fieldId`, `burstUntilDay`, `enablingTool: 'repair_burst_pipe'`, reason | yes |
| `NO_WATER_RIGHT` | no right for the field and no parcel-supported implicit right, or expired right | `fieldId`, reason | no (completion notice and observation do name `buy_water_right`) |
| `SOIL_SATURATED` | `soil.waterMm >= fieldCapacityMm` | `fieldId`, `waterMm`, `fieldCapacityMm`, reason | no |
| `BELOW_WILTING_POINT` | below wilting with no standing crop | `fieldId`, `waterMm`, `wiltingPointMm`, reason | no |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | requested acres > right.acres | `fieldId`, `permitId`, `permittedAcres`, `requestedAcres` | no |
| `WATER_RIGHT_EXCEEDED` | requested mm > remaining right mm | `fieldId`, `permitId`, `remainingMm`, `requestedMm` | no |
| `WELL_CAPACITY_EXCEEDED` | requested mm > today's capacity mm | `fieldId`, `wellId`, `remainingCapacityMm`, `requestedMm`, `suggestedMm`, `enablingTool: 'irrigate_field'`, `remedies`, reason | yes (remedies) |

Non-destructive: on any failure `assertIrrigationOrderGates` returns the **original** `state`, so the just-created work order and any in-memory implicit right are discarded. `checkIrrigationFeasibility` itself never writes.

Note: `WATER_RIGHT_ACREAGE_EXCEEDED` is not reachable in a normal fresh run because `acquireWaterRight` sets `right.acres = field.acres` and zone acres are bounded by `field.acres`; it is a defensive guard for a field whose acres changed after purchase.

## Findings

- **DW-04 (High)** - no irrigation-capable machine; misleading queue. See [findings-and-fixes.md](findings-and-fixes.md#dw-04).
- **DW-03 (High)** - `schedule_irrigation`/`schedule_fertigation` provider schemas. See [findings-and-fixes.md](findings-and-fixes.md#dw-03).
- **DW-01 (High)** - free implicit right satisfies this gate without a purchase. See [findings-and-fixes.md](findings-and-fixes.md#dw-01).
