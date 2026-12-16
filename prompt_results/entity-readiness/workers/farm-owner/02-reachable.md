# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Owner is crew capacity even with no hires | `capacityResourcesForState` derives crew as `1 + employed hands` (`src/farmbench/engine/scheduler/capacity.ts`) | source-verified |
| Delegation requires a hired worker | `lat.md/scheduler.md` "Supervisor hierarchy": delegation/chore tools appear only once an employed worker exists | source-verified (documented behaviour) |
| Owner daily band is state-derived | `ownerHoursForState` returns 10 h sustainable budget, 12 h cap, 1.5x band from `OWNER_OPERATOR_BANDS` (`capacity.ts:549-567`) | source-verified |
| Activation cap gate | `activateOperationWorkOrder` refuses `OWNER_HOURS_EXCEEDED` when `ownerHoursAfterBinding > OWNER_OPERATOR_BANDS.maxHoursPerDay` with `enablingTool: 'end_day'` (`src/farmbench/tools/registry-work-order-activation.ts:300-315`) | source-verified |
| Exhaustion gate | same handler refuses `OPERATOR_EXHAUSTED` at owner fatigue >= 90 or wellbeing score < 30 (`registry-work-order-activation.ts:292-299`) | source-verified |
| External-labour gate | `hire_contractor` is hidden when `externalLaborAllowed` is false (`src/farmbench/tools/registry/machinery/hire-contractor.ts`) | source-verified |

## Trace

- Public tool/action: `activate_work_order`, `resume_work_order`, `get_action_capacity`, `get_owner_status`.
- Registry entry: work-order activation entries.
- Schema: activation args (`workOrderId`, optional capability verdict inputs).
- Availability predicate: phase lookup plus domain prerequisites; no owner-specific lock.
- Handler: `activateOperationWorkOrder`.
- Engine mutation: `activateWorkOrder` on success.
- Scheduler/Night caller: `runScheduler` consumes active orders.
- Persisted state/invariants: order status transition.
- Observation/alert: `OWNER_HOURS_EXCEEDED` carries `projectedHours`, cap and enabling tool.
- Ledger/NAV settlement: none.
- Exact source symbols: `ownerHoursForState`, `ownerHoursAfterBinding`, `OWNER_OPERATOR_BANDS`.
- Evidence class: source-verified.

## Assessment

Pass with caveat: reachability is real for an owner-only farm, but the supervision/delegation branch is deliberately unavailable until a worker is hired, so the owner's span-of-control duties cannot be exercised in the opening state.
