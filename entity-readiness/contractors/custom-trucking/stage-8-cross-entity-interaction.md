# Stage 8 — Interaction with fields, herds, machines and staff

**Claim scope.** The booking consumes a real `fieldId` in phase M/A/E without changing crop/soil/bin state; hired trucking crew-days substitute for an unavailable owned truck/operator without double-counting labour; CDL/farm-exemption binds the real delivery driver; the service stays distinct from `hauling`, `combine_harvest`, `till`, `plant`. All **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field required, no crop/soil/bin mutation for trucking | `machinery.ts:994–1009` field + acres checks; effect branches only harvest/spray/till/plant `:1240–1316`; Night `coop-system.ts:332–398` returns unchanged for trucking | source-verified | pass |
| Booking uses a field but no labour/worker record | `machinery.ts:1158` `supplierId: fieldId`; `contractorOrder` uses `machineId/operatorId: 'CONTRACTOR'` (`:1375–1376`); no `state.labour` write anywhere in the hire path | source-verified | pass (no double-counted labour) |
| Owned machine/fuel is charged on the hire despite contractor crew | `machinery.ts:1330–1368` | source-verified | **fail (CT-05)** |
| CDL / farm-exemption binds the real delivery driver | `scheduler/index.ts#operatorQualifiedForOperation:239–307` (haul branch `:293–304`), `task-assignments.ts#cdlGateForHaul:274–299`, `#FARM_CDL_EXEMPT_MILES:174` | source-verified | pass for hired hands; owner exempt at `scheduler/index.ts:245–256` |
| Distinct from `hauling`, `combine_harvest`, `till`, `plant` | Service union `contractor-capacity.ts:14–23`, service list `machinery.ts:92–102`, valid services `:953–963`, op map `:1224–1235`, persisted `productId` `:1155`; no alias maps `trucking` to another service id | source-verified | pass |
| Trucking crew-days use the same capacity pool as other services | `contractorPoolCrewDays` keyed by `service` (`contractor-capacity.ts:90–107`), so `trucking` has its own 50-day pool; no cross-service drawdown | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` with `service:'trucking'`, real `fieldId`, integer-safe `acres` (validation gap CT-01), optional `bookOnly`/`startDay`. Real delivery via `schedule_delivery`/`haul_load`; owned-truck path via scheduler `activate_work_order` with a qualified operator.
- **Registration/availability predicate.** Single service id in `CONTRACTOR_SERVICES` (`machinery.ts:92–102`) and `validServices` (`:953–963`); external-labor gate applies to the hire tool, not to owned-truck work orders.
- **Handler.** Field resolution `:994–1009`; future booking `:1016–1191`; immediate hire `:1192–1425`, where `operation` is derived from `opMap` (`:1224–1235`) and only `harvest`/`spray`/`till`/`plant` get effect branches (`:1240–1316`). No herd/labour handler is invoked.
- **Engine mutation.** Booking writes `scheduled[]` with `supplierId: fieldId` and `productId: 'trucking'` (`:1149–1159`); immediate path appends a `workOrders` row with `machineId/operatorId: 'CONTRACTOR'` (`:1370–1401`) and applies machine wear/fuel (`:1330–1368` — CT-05). Fields, herds and inventory are untouched for trucking.
- **Scheduler/Night caller.** The synthetic contractor work order is marked `status: 'complete'` (`:1380`), so the scheduler never qualifies it. Real haul work orders go through `createOperationWorkOrder`/`activateOperationWorkOrder` (`logistics.ts:742–787`) and `operatorQualifiedForOperation` (`scheduler/index.ts:239–307`). Night settlement of a booked trucking hire applies no field effect (`coop-system.ts:398`).
- **Persisted state + invariants.** `workOrders.acres` permits fractional values (`invariants.ts:946–955`), but `scheduled.amountCents` does not have that allowance and can fault (CT-01); field/soil invariants `invariants.ts:957–...`.
- **Observation/alert.** `buildObservation` publishes field and work-order views (`observe.ts:1719–1760`) and contractor bookings (`observe-views.ts:2372–2384`) but does not label the trucking work order as contractor-operated or recorded-only (CT-06).
- **Ledger/NAV settlement.** Contractor expense and extra fuel expense (CT-05) both reduce cash; no inventory or labour payable is created by the hire.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

- **Exposed:** pass.
- **Reachable:** pass — real field and phase required.
- **Executed:** pass for the booking; the synthetic `complete` work order is not scheduler-driven, which is correct for a recorded-only hire but means no operator/CDL gate applies to it.
- **Effective:** **fail for purity** — machine condition and fuel cash change (CT-05); no labour double-count, no field effect.
- **Observable+recoverable:** partial — field/booking states are visible, recorded-only/contractor-driver semantics are not (CT-06).
- **Settled+durable:** partial — no phantom field effect, but booking metadata lacks a persisted semantic marker (CT-12).
- **Repeatable+economical:** not verifiable.

Findings: CT-01, CT-05, CT-06, CT-12, CT-17.
