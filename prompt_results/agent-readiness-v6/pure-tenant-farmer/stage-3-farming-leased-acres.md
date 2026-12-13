# Stage 3 - Farming leased acres

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `order_input`, `plant_field`, `irrigate_field`, `harvest_field`,
`activate_work_order`.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Reachable | Pass | a leased parcel materializes a field with the catalog soil class; it enters `state.fields` and therefore the normal agronomy and scheduler paths | `tools/registry/leases.ts:520-535`; `engine/scenario.ts:734-745` |
| Reachable | Pass | no gate checks parcel tenure before planting; a leased field is plantable exactly like an owned one | `tools/registry/field-work.ts:295-360` |
| Reachable | Partial | since a terminated lease never removes its field (T-02), the same permissiveness also lets a tenant keep farming after the lease ends | `tools/registry/leases.ts:2046-2130` | source-verified |
| Executed | Pass | `plant_field` books a real work order; activation binds machine and operator; the scheduler progresses and settles it | `tools/registry/field-work.ts`; `engine/scheduler/index.ts#runScheduler` | source-verified |
| Effective | Pass | irrigation feasibility is derived from persisted water rights/wells, not a caller label (`checkIrrigationFeasibility`) | `engine/water-rights.ts#checkIrrigationFeasibility` | source-verified |
| Effective | Pass | harvest settles yield into lots and posts the ledger through the shared crop completion path | `engine/scheduler/index.ts#applyCropWorkOrderCompletion` | source-verified |
| Effective | Pass | leased acres are not valued as owned in NAV, but their growing crops and inventory are | `engine/scoring.ts:1524-1534,1470-1520` | source-verified |
| Observable | Pass | field status, work-order status and capacity are readable | `get_field_status`, `get_action_capacity`, `get_work_order_status` | source-verified |
| Recoverable | Pass | planting refusals name enabling tools (e.g. block field -> `remove_perennial_block`, carryover wait) | `tools/registry/field-work.ts:308-325` | source-verified |

## Notes

- Production on leased acres is genuinely first-class; the tenancy problem is
  in rent and possession (stages 4-5), not in agronomy.
- Nothing was executed.
