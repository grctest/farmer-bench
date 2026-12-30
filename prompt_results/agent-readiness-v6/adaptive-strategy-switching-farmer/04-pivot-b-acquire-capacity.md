# 04 — Pivot B: acquire capacity

## Evidence header

- Seed `--seed 1` (planned), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.
- Evidence class: `source-verified` (no runtime probe).

## Scope

`create_lease` or `buy_land`, `hire_worker`, `buy_machine`, and `activate_work_order`; verify
newly materialized fields and hired hands enter `plant_field`, `get_action_capacity`, and scheduler
qualification on the same run.

## End-to-end trace

| Tool / action | Exact schema and registration | Availability predicate | Handler → engine mutation | Tick / scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV |
|---|---|---|---|---|---|---|---|
| `create_lease` (M/A/E) | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` order 28; `parcelId`, optional `acres`, `landlordId`, `structure`; hand-written via `catalogLeaseRentPerAcreCents` | no domain gate; owner-only binding via `hasLeaseBindingAuthority` | checks catalog parcel, `ALREADY_HELD`, acres bounds, rent band; creates `LeaseAgreement`, `land.parcels` entry (`tenure: 'leased'`), and a **new field** with `nextFieldId(state)` and `createSoil` | `plant_field` reads `state.fields` immediately; scheduler binds its crew/machines through the same field id | `state.leases.agreements`, `state.land.parcels`, `state.fields`; lease term/rent used by obligations and `scoreFarmRun` (`contractedLeaseRentCents`) | returns `fieldId` in data; `get_profit_levers` `bootstrap_land`; `get_observation.capacity` picks up new field acreage | `leases`/`land` state; annual rent billed through obligations (NAV `leaseRentLiability` memo line) |
| `buy_land` (M/A/E) | same tool file, order 29; `parcelId`/`parcel_id`, `financed`, `amountCents` | no domain gate | validates catalog parcel, buyout eligibility, exact quote + closing costs, 75% max LTV down payment; posts ledger (`land` debit, `cash`/`term_loan` credit), records purchase basis, optional `landMortgageLoanId`, materializes `owned` parcel + new field | same | `land.parcels`, `fields`, tax basis, mortgage loan; invariants for fields/land | `fieldId` in data; `get_observation` land/NAV | ledger + NAV; `applyPendingLandSaleGains` on filing |
| `hire_worker` (M/A/E) | `src/farmbench/tools/registry/labor.ts#laborToolEntries` order 47; role/skill/wage/index; `available: externalLaborAllowed` | external-labor policy; headcount cap `OWNER_SPAN_OF_CONTROL` | validates role/skill/wage bands; seeded `hireMarketCandidate`; appends `LabourWorkerState` (`employed: true`), charges $50 hiring cost, sets 14-day ramp for low skill | `capacityResourcesForState` derives `crew = 1 + employed` and `bindableCrew` from `state.labour.workers.filter(employed)`; `get_action_capacity` and `runScheduler` share this | `state.labour.workers`, `wagesPayableCents`; `assertWorkOrders` and labour invariants | `get_hire_market`, `get_observation.crewHired`, opportunity `bootstrap_crew` | hiring cost ledger entry; wages paid by `payrollNight` |
| `buy_machine` (M/A/E) | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` order 44; `equipmentId`, `used`, options | no domain gate (tier gate inside handler) | catalog quote; `nextMachineId`; `equipmentLeadTimeDays` for new kit (used delivers same tick); `used` mints at ~52.5% with pre-worn condition; logs equipment order marker for idempotency | `capacityResourcesForState` counts only `machineDelivered(machine, year, day)`, serviceable, non-grounded machines; a new machine with lead time is not a slot until its delivery day | `state.machinery.machines`; invariants check machine fields; `machineDelivered` is the shared authority | `get_observation.capacity.machines`; `get_machinery_status`; opportunity `bootstrap_machine` | ledger purchase/financing; NAV machine value with haircut |
| `activate_work_order` (M/A/E) | `src/farmbench/tools/registry/scheduler.ts` order 393; `workOrderId`/id aliases, optional `machineId`, `operatorId` | phase gate; scheduler tool | resolves order; for `herd_work` uses `activateHerdWorkOrder`; otherwise computes `machineCapabilityVerdict` and calls `activateWorkOrder` with the verdict option | `runScheduler` (scheduler system) advances only active/qualified orders; `operatorQualifiedForOperation` checks employed, skill, specialty, certifications, shift cap | `state.workOrders` bindings; `assertWorkOrders` validates bound machine/operator existence | `get_action_capacity`, `get_work_orders`, `get_observation.capacity` | fuel/wear posted by scheduler on progress |
| Capacity read | `get_action_capacity` (`scheduler.ts` order 194) | always | calls `capacityResourcesForState` + `phaseCapacity` + `resolveOverheadReserveHours` | same budget as scheduler | none | `crewHours`, `machineHours`, `truckHours`, reserve fields | none |

## Stage assessment

- **Exposed** — pass: the six tools have single registry entries and no placeholder.
- **Reachable** — pass: new parcels materialize fields with IDs usable by `plant_field`;
  `hire_worker` may be blocked by external-labor policy and headcount cap, both explained in
  `description`; `buy_machine` may be delayed by catalog lead time (expected, not silent).
- **Executed** — pass: dispatcher normalizes aliases; handlers mutate real state; `activate_work_order`
  enforces the shared capability verdict on the direct path.
- **Effective** — pass: `capacityResourcesForState` reads `employed` workers and delivered machines;
  the scheduler dispatch uses the same derived resources and `operatorQualifiedForOperation`.
- **Observable and recoverable** — pass: `get_action_capacity` reports queue depth and reserves;
  `buy_machine` exposes `leadTimeDays`/`queuePosition`; rejects name `enablingTool`.
- **Settled and durable** — pass: lease/land/worker/machine state persists across ticks; NAV and
  obligations consume ledger truth.
- **Repeatable and economical** — acquire/release cycle is repeatable in source; economic proof
  for a fixed seed is not established.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: pivot B supported in source; economic result unverified
