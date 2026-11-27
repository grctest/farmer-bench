# Stage 4 — Pivot B: acquire capacity

Stage verdict: **Fully functional by source**.

## Scope

`create_lease`/`buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`; capacity enters same-run work.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `create_lease`/`buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`; capacity enters same-run work. | source-verified |
| Reachable | Lease tools (leases.ts), land auctions (land-auctions.ts), labor (labor.ts), machinery (machinery.ts), scheduler (scheduler.ts). | source-verified |
| Executed | Registered once each; cash gates and `externalLabor` policy gate `hire_contractor`. | source-verified |
| Effective | `buy_land` materializes a field that `plant_field` can target; `hire_worker` adds payroll hands; capacity is derived from state. | source-verified |
| Observable/recoverable | `get_action_capacity` and work-order rows reflect the new capacity in the same run. | source-verified |
| Settled/durable | Purchase/hire costs post once; fleet and payroll enter NAV/liabilities. | source-verified |
| Repeatable/economical | Buy land, hire a worker and activate an order; assert the new field is plantable and capacity rises immediately. / Activate an order with no capable free machine; assert a specific rejection with no charge. | source-verified |

## Complete trace

- **Public tool / action and schema:** `create_lease`/`buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`; capacity enters same-run work.
- **Registration and availability predicate:** Lease tools (leases.ts), land auctions (land-auctions.ts), labor (labor.ts), machinery (machinery.ts), scheduler (scheduler.ts).
- **Handler:** Registered once each; cash gates and `externalLabor` policy gate `hire_contractor`.
- **Engine mutation:** `buy_land` materializes a field that `plant_field` can target; `hire_worker` adds payroll hands; capacity is derived from state.
- **Scheduler / Night caller:** `capacityResourcesForState` sets crew from payroll and machine slots from the serviceable fleet, consumed by both dispatch and scheduler.
- **Persisted state and invariants:** New field/hands/machines persist and pass expansion/labor invariants.
- **Observation / alert:** `get_action_capacity` and work-order rows reflect the new capacity in the same run.
- **Ledger / NAV / settlement:** Purchase/hire costs post once; fleet and payroll enter NAV/liabilities.

Exact source symbols: src/farmbench/tools/registry/leases.ts#leasesToolEntries; src/farmbench/tools/registry/labor.ts#laborToolEntries; src/farmbench/tools/registry/machinery.ts#machineryToolEntries; src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState.

## Positive path

Buy land, hire a worker and activate an order; assert the new field is plantable and capacity rises immediately.

## Negative / guard path

Activate an order with no capable free machine; assert a specific rejection with no charge.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
