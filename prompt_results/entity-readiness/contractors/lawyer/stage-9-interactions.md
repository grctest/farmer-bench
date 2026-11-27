# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict: Fully functional** — the lawyer consumes only the request arguments and `state.clock`, and binds no work order, machine, field, herd or staff.

## Public tool / action and exact schema

- `manage_consultation action=request|status` (`tools/registry/consultation.ts:30-83`); no `fieldId`, `herdId`, `machineId`, `operator`, `quantity` or work-order field in the closed schema entry.

## Registration / availability predicate

Single M/A/E entry with **no** `available`/`prerequisite`, not in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-517`), so no herd/capacity/certification dependency is introduced.

## Handler / engine mutation

- `requestConsultation` reads only `state.clock`, `consultationsFor(state)`, `state.finance.cashCents` and `state.ledger` (`consultation.ts:183-275`). It never touches `fields`, `herds`, machines, `staff`/crew, `workOrders` or `extendedSystems` seams other than `consultations`.
- `advanceConsultationNight` reads only the consult list, `clock`, `seed` (`282-345`). It writes `consultations` and `notices` only.

## Scheduler / Night caller

The scheduler (`engine/scheduler/index.ts#runScheduler`) is a separate TickSystem (`tick.ts:32`); it is never invoked by the consultation path. The Night caller is `finance-system.ts:139`.

## Persisted state and invariants

Only `extendedSystems.consultations` and `notices` change (`consultation.ts:171-180,331-344`); `assertConsultationState` and the global hub validate (`invariants-extra.ts:1006-1044`, `invariants.ts:133`).

## Observation / alert

`consultationAlerts` (`observe-views.ts:2147`) adds an event alert; no field/herd status field is altered.

## Ledger / NAV settlement

Fee posting only (`consultation.ts:246-262`); no inventory, labour or capacity charge.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `requestConsultation` state reads | `src/farmbench/engine/consultation.ts:183-275` |
| `advanceConsultationNight` writes | `src/farmbench/engine/consultation.ts:282-345` |
| `availableToolsForState` | `src/farmbench/tools/registry.ts:498-517` |
| `CANONICAL_SYSTEM_ORDER` (scheduler separate) | `src/farmbench/engine/tick.ts:26-43` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | No work-order/resource args | Pass | source-verified |
| Reachable | No hidden capacity/labour dependency | Pass | source-verified |
| Executed | No scheduler binding created | Pass | source-verified |
| Effective | Only consult state + fee change | Pass | source-verified |
| Observable | No spurious field/herd alerts | Pass | source-verified |
| Settled | No inventory/labour settlement | Pass | source-verified |
| Repeatable | Independent of farm operations | Pass | source-verified |

## Regression scenarios

- **Positive:** booking a lawyer consult with an empty field/herd state leaves `fields`, `herds`, `machines`, `workOrders` and `staff` byte-identical; only `consultations`, `ledger`, `finance.cashCents` and notices differ.
- **Negative:** sending `machineId`/`herdId`/`operator` arguments is ignored by the handler (not part of the closed schema) and cannot mint a work order or charge labour.

Runtime: **not re-probed**.
