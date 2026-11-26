# Stage 8 — Interaction with fields, herds, machines and staff (§3.8)

**Stage verdict: Partially functional. Real fieldId and energy-site refusal are source-verified; enterprise-use fields are not refused at booking, the enabling plant is not bound to the booking, and hired crew-days are not translated into scheduler labour capacity. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| Booking consumes a real `fieldId` | `src/farmbench/tools/registry/machinery.ts#hire_contractor.invoke` (898–899, 994–997) | source-verified | Reachable | pass |
| Booking requires phase M/A/E | `machinery.ts` (891), `registry.ts#TOOLS_BY_PHASE` (452–468), `dispatcher.ts` (1106–1135) | source-verified | Reachable | pass |
| Enabling `plant_field` changes only that field's stand | `registry-work-order-planting.ts#createPlantingWorkOrder` (390–395, 1023–1028) and `crop-completion.ts#applyPlantCompletion` (439–459) operate on the requested `fieldId` only | source-verified | Effective | pass for the enabling path |
| Night contractor plant effect changes the booked field, not the work order's field | `coop-system.ts#contractorBookingFieldEffect` (328–331, 364–387) uses `item.supplierId` as field and an unrelated work order's crop/seed data | source-verified | Effective | **fail (CP-01)** |
| Enterprise-use / CRP field not refused at booking | `machinery.ts` (998–1000) checks only `field.energyUse`; `registry-work-order-planting.ts` (397–407) checks `enterpriseUse` and returns `PRECONDITION_FAILED` with `terminate_land_enterprise` | source-verified | Reachable | **fail (CP-11)** — paid booking can be unplantable |
| Hired crew-days substitute for an unavailable owned planter/operator without double-counting labour | Immediate path selects a serviceable owned machine (`machinery.ts` 1330–1368) and charges wear/fuel, while the work order uses `machineId:'CONTRACTOR'`/`operatorId:'CONTRACTOR'` (1370–1390). No scheduler capacity slot is consumed for contractor work. Booked path uses `coop-system.ts#contractorBookingWorkOrder` (280–318) with the same sentinel ids | source-verified | Effective | pass with caveat: `crewDays` is only a booking quantity, never converted into scheduler slots (documented as capacity proxy) |
| Preceding crop rotation memory respected | `registry-work-order-planting.ts#collectPlantingWarnings` (91–198) uses `yearsSinceCrop`/`diseaseIntervalInoculum`; `crop-completion.ts#applyPlantCompletion` uses rotation via quality factors | source-verified | Effective | pass for enabling path; Night path bypasses these warnings (CP-01) |
| Seed inventory respected | `registry-work-order-planting.ts` (659–668, 1044–1058), `input-market.ts#consumeSeedInventoryForPlantOrder` (1285–1348) | source-verified | Effective | pass for enabling path |
| Distinct from `drill`, `till`, `tiling`, `combine_harvest` | `contractor-capacity.ts#ContractorService` (14–23), `#BASE_RATE_CENTS` (26–36), `#PEAK_WEEK` (39–49), `#BASE_POOL_CREW_DAYS` (55–65); `machinery.ts#CONTRACTOR_SERVICES` (92–102); `machinery.ts#hire_contractor` validServices (953–963) | source-verified | Exposed | pass |
| No interaction with herds/staff for `plant` | Source-verified absence: no herd/labour mutation in the `plant` booking branch (`machinery.ts` 1016–1190) or Night plant branch (`coop-system.ts` 364–388) | source-verified | n/a | pass (in scope only as non-interference) |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` with `service:'plant'`, `fieldId`, `startDay`/`bookOnly`; `plant_field` with matching `fieldId`, `cropId`, `seedUnits`. Schemas: `input-schema-fallbacks.json#tools.hire_contractor` and `#tools.plant_field`.
- **Registration / availability predicate.** `machinery.ts#machineryToolEntries` (180); `registry.ts#availableToolsForState` (498–517).
- **Handler.** `machinery.ts#hire_contractor.invoke` (894–1425); `registry-work-order-planting.ts#createPlantingWorkOrder` (385–1123); `coop-system.ts#contractorBookingFieldEffect` (321–399).
- **Engine mutation.** Booking item in `state.scheduled` (`machinery.ts` 1149–1164); field stand through scheduler plant completion (`scheduler/index.ts` 1660–1691) or Night synthetic completion (`coop-system.ts` 380–387); owned machine wear/fuel on immediate path only (`machinery.ts` 1330–1368).
- **Scheduler / Night caller.** `scheduler/index.ts#createSchedulerSystem` (operator qualification at `operatorQualifiedForOperation`, capacity at `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`); `labor-system.ts#runNightDomainPasses` (606–611) → Night settlement.
- **Persisted state + invariants.** `field.cropStand`, `field.fieldHistory`, `state.inventory`, `state.scheduled`, `state.machinery.machines`. `assertStateInvariants` (`state/invariants.ts`) validates global consistency; no contractor-specific rule (source-verified absence).
- **Observation / alert.** Per-field soil temperature/trafficability in `observe-views.ts` (1284, 1395–1406); `PRECONDITION_FAILED` names `terminate_land_enterprise` (`registry-work-order-planting.ts` 400–406).
- **Ledger / NAV settlement.** `contractor_expense`/`cash` at Night (`coop-system.ts` 480–492); seed expense (`registry-work-order-planting.ts#postPlantingSeedExpense` 272–381); stand value in NAV (`scoring.ts` 951–962).
- **Exact source symbols.** `machinery.ts#hire_contractor`, `#bookedCrewDaysForWeek`; `registry-work-order-planting.ts#createPlantingWorkOrder`, `#collectPlantingWarnings`; `coop-system.ts#contractorBookingFieldEffect`, `#contractorBookingWorkOrder`; `crop-completion.ts#applyPlantCompletion`; `scheduler/capacity.ts#capacityResourcesForState`.

## Findings

CP-01, CP-11. Runtime not re-probed.
