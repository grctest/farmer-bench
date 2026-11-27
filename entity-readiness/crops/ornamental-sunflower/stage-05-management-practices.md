# Stage 5 — Management practices: best and worst

**Gate result:** Exposed ✓ (generic field work) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-01, SF-02, SF-06, SF-10).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crop-operations.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Work orders bind machine + operator and enforce specialty mapping | `work-orders.ts#WORK_ORDER_OPERATIONS:16-45`; `scheduler/index.ts#SPECIALTY_FOR_OPERATION:234-252` | source-verified | Exposed ✓ (generic) |
| No flower cut operation or cutter | `work-orders.ts:16-45`; `catalog/data/equipment.json` (`forage_cutter` only) | source-verified | **Reachable ✗** (SF-02) |
| Trafficability, weather, calibration and bee-hazard gates are live generically | `soil.ts#isTrafficable:630`, `#soilTrafficabilityReason:462`; `bees.ts` bloom-spray warning (~1685) | source-verified | Effective (no flower stand) |
| A hired hive is a real apiary capacity input but not a flower-grade input | `bees.ts#POLLINATION_CROP_HIVES:512`; `#pollinationFactor:568` | source-verified | Effective ✗ (SF-06) |
| Rejected work rolls back with typed codes | `runner/dispatcher.ts#invokeTool:832`, `#invokeBatch:1606` | source-verified | Recoverable (generic) |
| No flower enabling tool/alert | `observe-alerts.ts#noticeEnablingTool:2309`; `buildObservation:2280` | source-verified | Observable ✗ (SF-10) |

## Full trace

- **Public tool / action + schema.** `plant_field`, `fertilise_field`, `spray_field`, `harvest_field`, `activate_work_order`; no `cut_flowers`/ornamental action. Schemas at `tools/input-schema-fallbacks.ts:881`; validation at `runner/tool-validation.ts:39`.
- **Registration / availability predicate.** `registry.ts:578,714`; a flower order cannot be created because the crop id is rejected.
- **Handler.** `tools/registry-work-order-harvest.ts#createHarvestWorkOrder` and `crop-completion.ts:2394`; no flower branch.
- **Engine mutation.** Generic completion mutates stands/soil/lots/ledger; no flower state.
- **Scheduler / Night caller.** `scheduler/index.ts:234` binds `machine_operator`; `tick.ts:26-43`.
- **Persisted state and invariants.** `FarmState.scheduled`/`fields[].cropStand`/`inventory`; `state/invariants.ts:102`. No flower order.
- **Observation / alert.** Generic deadlines and enabling tools only.
- **Ledger / NAV settlement.** Generic cost posting; no per-cut stem cost stack.
- **Exact symbols.** `work-orders.ts:16`; `scheduler/index.ts:234`; `equipment.json`; `soil.ts:462,630`; `bees.ts:512,568`; `dispatcher.ts:832,1606`; `crop-completion.ts:2394`.

## Defects

SF-02 (Critical): no cutter/cut operation. SF-06 (High): hive is cosmetic for the flower crop. SF-10 (Medium): no bloom enabling tool.
