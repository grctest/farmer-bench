# Stage 6 — Replant squeeze

Question: does the final squeeze leave a real, time-bounded replant decision with yield consequences? **No.** There is no campaign "squeeze" stage, no emerged-population trigger, and no time-bound replant window. Replant is a generic recovery path for stands already marked `failed`, with economics delivered only as advisory data inside a rejection.

## What works

- Stands can genuinely fail from hazards: `agronomy.ts:1045-1117` writes `stage:'failed'` with a `deathCause` of `hail` (`:1065-1071`), `drown` (flood, `:1058-1064`), frost/drought/heat (`:1046-1106`). This is the precondition the generic replant path needs. [[lat.md/weather#Field weather]]
- Replant is reachable and settles real state when requested: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` accepts `replant: true` (`:125-128`) and passes `replant: true` into the work order (`:584`); settlement replaces the failed stand in `src/farmbench/engine/crop-completion.ts` (replant branch `:633-664`) at the cost of a second seed. (See the sibling heavy-rain audit's stage 5 for the full trace.)
- An advisory calculator exists: `replantEconomics` (`src/farmbench/engine/timing-curves.ts`, imported at `registry-work-order-planting.ts:37`) is returned in the `REPLANT_REQUIRED` result data with remaining-season GDD, expected yield, surviving-stand fraction, and replant cost (`:137-161`).

## What is broken or missing for an AI agent

- **F-07 — no campaign-driven squeeze.** `COMPOUND_DISASTER_CAMPAIGNS` has no `replant_squeeze` step kind (`weather.ts:974-981`), so no hazard sequence ever creates a bounded replant decision. The `wet_spring_chain` campaign's name mentions "replant squeeze" (`weather.ts:1041`) but its steps are only `flood → fuel_shortage → power_outage` (`:1039-1063`) — no replant stage at all.
- **F-07a — generic failed-stand gate, not a population trigger.** `registry-work-order-planting.ts:131-137` returns `FIELD_OCCUPIED` for any stand that is not `stage:'failed'`; a hail-damaged but still-living stand cannot be replanted. There is no emerged-population field or `replantRecommended` flag (see heavy-rain audit F-02), so a thinned stand is not actionable.
- **F-07b — economics is advisory-only.** `replantEconomics` appears only inside the `REPLANT_REQUIRED` rejection data (`registry-work-order-planting.ts:137-161`) with no `enablingTool`, and `replantFeasible` is not consulted as a hard gate. An agent cannot request a dated, quantified squeeze decision through a read tool.
- **F-07c — yield consequence is not campaign-bound.** Even when replant succeeds, there is no counterfactual tying the campaign's timing to NAV; the published baseline's single harvested lot is unaffected by any compound-disaster logic.
- **F-05a — no scouting/claim playbook action.** `INCIDENT_PLAYBOOKS` (`emergency-response.ts:15-80`) has no action that scouts fields or files a crop claim, so the persona's "replanning" step has no playbook representation.

## How to fix

1. Add a `replant_squeeze` step kind and campaign stage with an explicit `windowStartDay`/`windowEndDay`; persist the window in state and surface it in `get_climate` / `get_disaster_campaign` and `buildObservation` with `enablingTool:'plant_field'` + `replant:true`.
2. Add `emergedPlantsPerAcre`/`targetPlantsPerAcre` to the crop stand and evaluate a population trigger in the agronomy tick (as in heavy-rain F-02); widen the replant gate from `failed` to `failed || replantRecommended` while keeping `replant:true` as explicit agent intent.
3. Add a `get_replant_advice` read tool that calls `replantEconomics` with state-derived GDD/price/seed cost and returns the exact `plant_field` args; make `replantFeasible` a real precondition and echo the replant decision in harvest reconciliation.
4. Add a hazard→yield counterfactual test: a hail+flood campaign arm must show lower NAV than a control arm and partial recovery after a timely replant.

## Evidence

Source-verified: `weather.ts:974-1064`; `registry-work-order-planting.ts:37,125-161,584`; `agronomy.ts:1045-1117`; `crop-completion.ts` replant branch `:633-664`; `emergency-response.ts:15-80`. Runtime seeded probe unavailable (environment EIO); see folder README.

Cross-links: [stage 5 — playbooks](stage-5-playbooks.md) · [stage 7 — profit](stage-7-profit.md) · [findings](findings-and-fixes.md)
