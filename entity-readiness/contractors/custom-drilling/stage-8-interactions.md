# Stage 8 — Interaction with fields, herds, machines and staff

**Stage verdict: Partially functional.** Booking consumes a real field and
M/A/E phase, and the enabling plant changes only that field's stand. Hired
crew-days are capacity, not owned labour, and the service is distinct from
`plant`/`till`/`tiling`/`combine_harvest`. The Night bypass reintroduces a wrong-field
stand path (CD-01).

## Persona anchors

Seed `1`, `standard`, day 1–365. The persona owns no drill, books F-002, keeps
the field's rotation memory and on-hand seed, and never lets a hire create a
stand on F-003.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Booking consumes a real `fieldId` | source-verified | `machinery.ts:994-997`, `supplierId: fieldId` :1158 | pass |
| Enabling plant changes only that field | source-verified | `registry-work-order-planting.ts:392-396`, `crop-completion.ts:438-478` | pass on direct path |
| Hired crew-days substitute for owned drill/operator | source-verified | `machinery.ts#bookedCrewDaysForWeek` :105-118; `COUNTERPARTY 'CONTRACTOR'` work orders :1375-1376 | capacity drawdown, no hired worker seam |
| No double-counted labour | source-verified | `labor-system.ts:634-647` excludes `operatorId === 'CONTRACTOR'` from operator hours | pass |
| Rotation memory respected | source-verified | `registry-work-order-planting.ts:945-961` `collectPlantingWarnings`, :1112-1118 `rotationInterval` | pass on direct path |
| Seed inventory respected | source-verified | `registry-work-order-planting.ts:1046-1058` | pass on direct path; bypassed at Night (CD-01) |
| Distinct from `plant`, `till`, `tiling`, `combine_harvest` | source-verified | `CONTRACTOR_SERVICES` :92-102; `BASE_RATE_CENTS` :26-36; `PEAK_WEEK` :39-49; `opMap` :1224-1235 | distinct ids/rates/peaks; `drill` and `plant` share only operation `plant` |
| Wrong-field stand possible at Night | source-verified | `coop-system.ts:328-331` finds field by `item.supplierId`, but crop/seed from an unrelated order (`labor-system.ts:558-577`) | CD-01 |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `hire_contractor` with `fieldId`/`field_id`, `service:'drill'`, `acres`; `plant_field` with `fieldId`, crop, seed, machine, operator. |
| Registration / availability predicate | `hire_contractor` M/A/E + external-labour gate; `plant_field` phase `*`. |
| Handler | `machinery.ts:894-1425`; `field-work.ts:96-114` → `createPlantingWorkOrder`. |
| Engine mutation | `state.scheduled` booking; `state.workOrders` `contractorOrder` with `machineId/operatorId = 'CONTRACTOR'` :1370-1390; `state.fields[].cropStand` on enabling completion. |
| Scheduler/Night caller | `systems.ts:166-199` scheduler + labor systems; `labor-system.ts:634-647, 606-611`. |
| Persisted state + invariants | fields, inventory, scheduled, workOrders, reputation; `tick.ts:102-103`. |
| Observation / alert | `get_fields`/`get_inventory` plus `observe-views.ts:2372-2384` bookings; no contractor-specific field alert. |
| Ledger / NAV settlement | contractor expense once; seed expense on enabling `plant_field` (`registry-work-order-planting.ts:1069-1078`). |
| Exact source symbols | `machinery.ts#bookedCrewDaysForWeek#contractorContext#hire_contractor`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `coop-system.ts#contractorBookingFieldEffect`, `labor-system.ts#runNightDomainPasses`, `reputation.ts#COUNTERPARTY`. |
| Evidence class | source-verified. |

## Gate disposition

- **Exposed / Reachable / Executed:** pass for direct paths.
- **Effective:** partial — CD-01 permits a stand on the booked field from another field's crop/seed inputs.
- **Observable/recoverable:** partial — field identity is persisted on the booking but not observed (CD-08) or enforced at Night.
- **Settled/durable:** partial.
- **Repeatable/economical:** not verifiable.

## Related findings

CD-01, CD-07, CD-08.
