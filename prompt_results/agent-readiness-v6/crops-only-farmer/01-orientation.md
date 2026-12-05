# Stage 1 — Orientation (crops-only)

**Gate verdict: Functional in source.**

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Public tools | `get_field_status` (`tools/registry/observability.ts:458`), `get_crop_guide` (`:1565`), `get_observation` (`observe.ts#buildObservation:2965`), `get_action_capacity` (`tools/registry/scheduler.ts:188`), soil/weather views (`get_soil_report`, field weather in field status per `lat.md/weather.md#Field weather`) | source-verified |
| Field truth | Trafficability (`isTrafficable`/`soilTrafficabilityReason`, `engine/soil.ts`), growth stage/GDD (`phenology.ts#createCropStand/stageForGdd`), predicted flowering (`predictedFloweringDayFor`), weed seedbank projection (advisory, labelled as such) | source-verified |
| Pending inputs | Observation `pendingInputs` lists paid-but-undelivered orders with due day (`lat.md/tools.md#Observations`; engine `inputMarketObservation`, `input-market.ts:1496`) — agent can see seed has not arrived | source-verified |
| Work-order resume | Proposed orders surface as `work_order` alerts naming `activate_work_order` with machine/operator (`lat.md/tools.md#Observations`); paused-operator/breakdown alerts name `repair_machine` + `activate_work_order`; deadlines include planting windows (`work-order-planning.ts#plantingWindowsForCrop`), contract/insurance/compliance dates (60-d horizon) | source-verified |
| Persona-critical slot | Historical CRO-04 **resolved in source:** `PERSONA_CRITICAL_OPPORTUNITY_IDS` includes `sell_spot` etc. (`observe.ts:106-119`); `selectObservedOpportunities` reserves 1 of 8 slots for critical levers before relevance fill (`:649-669`) | source-verified |
| Capacity | `get_action_capacity` reports the same `capacityResourcesForState` slots the scheduler dispatches on (crew = 1+employed, machines = serviceable delivered fleet, trucks = `grain_truck*`) per `lat.md/scheduler.md#Capacity` | source-verified |
| Ledger/NAV | Read-only; growing-crop value via `growingCropValueCents` in NAV (`scoring.ts` crop pricers) | source-verified |
