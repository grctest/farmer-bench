# Stage 5 — Management practices: best and worst

**Result: partially functional** (CF-A1 High — dead `cut_flowers` operation/`flower_cutter` crew binding; CF-A7 Low — cooler capacity not at cut). Gates E/R/X/F/O pass; P partial.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `plant_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `harvest_field`, `activate_work_order`, `manage_harvest` (`book_custom_crew`), `build_structure` (`flower_cooler`), `manage_storage action=hold_flowers`, `scout_field`. |
| Exposed / schema | Mutation tools in `field_work`/`scheduler`/`operations` domains; `activate_work_order` re-derives machine capability and operator qualification; caller attestation keys dropped via `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`. |
| Reachable | A cut order is booked only when `flowerStandHarvestReady` (flowering, window, cuts owed), the field is trafficable (or `trafficOverride`), a flower price exists, and a matching custom crew of ≥4 pickers is booked (`registry-work-order-harvest.ts#577-600`). It is then activated by scheduler. |
| Handler / engine | Planting settles seed, population and seedbed (`applyPlantCompletion`); spray/fertilize settle chemistry (`crop-operations.ts#applyFertilizerWorkOrder/#applySprayWorkOrder`); harvest settles via `applyCropWorkOrderCompletion` → `applyFlowerHarvestCompletion`. Work that cannot bind stays `queued` with an actionable `enablingTool`, not charged-and-forgotten. |
| Machine scoping | `catalog/data/equipment.json#flower_cutter` has `capabilities:['harvest','cut_flowers']` and `crop_scope:['cut_flowers','sunflower_flowers']`; `scheduler/machine-capability.ts#863-899` refuses a flower cut unless a flower-scoped cutter is bound, even with a header mismatch override. |
| Crew scoping — **defect** | `WORK_ORDER_OPERATIONS` includes `cut_flowers` and `SPECIALTY_FOR_OPERATION['cut_flowers']='flower_cutter'`, but the live harvest handler books `operation:'harvest'` (`registry-work-order-harvest.ts#571/#931`). Dispatch therefore checks `machine_operator`, not the `flower_cutter` 0.6 skill floor; no flower tool dispatches the `flower_cut` chore (a generic `start_work_order` forwards an `operation` string but does not advertise `cut_flowers`). See CF-A1. |
| Scheduler / Night | `createSchedulerSystem` dispatches by `sortWorkOrders`, posts fuel/wear; Night `advanceStoredCropQuality` decays held lots; `postFlowerCutLabour` posts per-cut wages once per field/crop-year/cut key. |
| Persisted state / invariants | Work-order status/effectData, `flowerCutting.cutsThisYear`, `flowerCutLabour.postings`, structure/inventory lots; invariant guards on cut ledger and ledger balance. |
| Observation / alert | `get_field_status` publishes next enabling tool; `get_action_capacity` publishes crew/machine slots; `QUEUED`/`HAND_HARVEST_CREW_REQUIRED` results name `activate_work_order`/`manage_harvest`. |
| Ledger / NAV | `postFlowerCutLabour` debits `labor`/credits `cash`; cut labour and cooler/packing costs feed `flowerEnterpriseBudget`; NAV reads posted balances. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Prepared seedbed/population changes persisted stand | `crop-completion.ts#applyPlantCompletion`, `crop-interventions.ts#plantingSeedbedFactor/#downForceEstablishmentFactor` | source-verified |
| Flower cutter is crop-scoped, not a generic mower/combine | `catalog/data/equipment.json#749`, `scheduler/machine-capability.ts#863-899` | source-verified |
| Four-crew hand-cut labour binds hours/cash | `scheduler/capacity.ts#HAND_HARVEST_LABOUR.cut_flowers` (4 crew / 12 h/ac / 48,000 c), `registry-work-order-harvest.ts#577`, `labor.ts#postFlowerCutLabour` | source-verified |
| Blocked work is recoverable, not paid-and-forgotten | `maybeActivateCropWorkOrder`, `activate_operation_work_order` (queue with `enablingTool`), `carry-over.ts#autoResumeDecision` | source-verified |
| Cut crew specialty is live — **dead** | declared at `scheduler/index.ts#265` / `workforce.ts#44`, but no tool passes `operation:'cut_flowers'` | source-verified |
| Cooler capacity checked at cut — **missing at cut** | `crop-completion.ts#1459` uses `flowerCoolingGate` only; capacity gate at `storage.ts#1803` | source-verified |

**Findings:** CF-A1 (High), CF-A7 (Low) — exact fixes in `findings-and-fixes.md`.
