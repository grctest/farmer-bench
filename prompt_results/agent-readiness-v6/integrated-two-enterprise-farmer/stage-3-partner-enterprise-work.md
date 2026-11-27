# Stage 3 — Partner enterprise work

Stage verdict: **Fully functional by source**.

## Scope

Feed, water, care, health, planting, spraying, harvest and work orders for the second domain; `get_action_capacity` and qualification.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Feed, water, care, health, planting, spraying, harvest and work orders for the second domain; `get_action_capacity` and qualification. | source-verified |
| Reachable | `manage_livestock`, field-work and scheduler tools registered once each. | source-verified |
| Executed | Domain availability gates and machine/operator capability checks are in `activateOperationWorkOrder`. | source-verified |
| Effective | Handlers mutate both domains; scheduler binds qualified resources from `capacityResourcesForState`. | source-verified |
| Observable/recoverable | Proposed orders surface as alerts naming `activate_work_order` with machine/operator needs. | source-verified |
| Settled/durable | Charges post once when work completes; one domain cannot silently consume the other's cash. | source-verified |
| Repeatable/economical | Run paired field and livestock chores with shared labor; assert capacity is consumed once per order. / Schedule two orders requiring the same single machine; assert the second queues rather than double-booking. | source-verified |

## Complete trace

- **Public tool / action and schema:** Feed, water, care, health, planting, spraying, harvest and work orders for the second domain; `get_action_capacity` and qualification.
- **Registration and availability predicate:** `manage_livestock`, field-work and scheduler tools registered once each.
- **Handler:** Domain availability gates and machine/operator capability checks are in `activateOperationWorkOrder`.
- **Engine mutation:** Handlers mutate both domains; scheduler binds qualified resources from `capacityResourcesForState`.
- **Scheduler / Night caller:** Night scheduler and crop/livestock systems advance both in canonical order.
- **Persisted state and invariants:** Work-order and herd/field records pass invariants after each mutation.
- **Observation / alert:** Proposed orders surface as alerts naming `activate_work_order` with machine/operator needs.
- **Ledger / NAV / settlement:** Charges post once when work completes; one domain cannot silently consume the other's cash.

Exact source symbols: src/farmbench/engine/systems.ts#createStandardSystems; src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState; src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder.

## Positive path

Run paired field and livestock chores with shared labor; assert capacity is consumed once per order.

## Negative / guard path

Schedule two orders requiring the same single machine; assert the second queues rather than double-booking.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
