# Stage 4 — Pivot B: acquire capacity

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`create_lease` or `buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`; newly materialized fields and hired hands enter `plant_field`, `get_action_capacity` and scheduler qualification on the same run.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | lease/land/labor/machinery/scheduler tools registered once. | source-verified |
| Reachable | Cash gates and prerequisites; field/worker/materialization. | source-verified |
| Executed | `buy_land` creates plantable field; `hire_worker` adds qualified hand. | source-verified |
| Effective | `get_action_capacity` and scheduler qualification read new capacity. | source-verified |
| Observable/recoverable | New field ids and workers observable; enabling tools named. | source-verified |
| Settled/durable | Capital/payroll postings once; obligations persist. | source-verified |
| Repeatable/economical | Duplicate purchase/hire rejected; lease obligations remain. | source-verified |

## Complete trace

- **Public tool / action and schema:** `create_lease`, `buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`.
- **Registration and availability predicate:** `leasesToolEntries`, `landAuctionsToolEntries`, `laborToolEntries`, `machineryToolEntries`, `schedulerToolEntries`.
- **Handler:** Handlers create fields, workers, machines and activate orders.
- **Engine mutation:** New capacity immediately available to `plant_field` and scheduler.
- **Scheduler / Night caller:** `capacityResourcesForState` reads new resources; Night automations continue.
- **Persisted state and invariants:** `assertStateInvariants` and safe-integer/duplicate-id guards.
- **Observation / alert:** New field ids and capacity observable.
- **Ledger / NAV / settlement:** Capital/payroll post once; machines/structures in NAV.

Exact source symbols: src/farmbench/tools/registry/leases.ts#leasesToolEntries; src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries; src/farmbench/tools/registry/labor.ts#laborToolEntries; src/farmbench/tools/registry/machinery.ts#machineryToolEntries; src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState.

## Positive path

Buy land mid-season and assert `plant_field` targets the new field id with scheduler qualification on the same run.

## Negative / guard path

Buy land with insufficient cash; assert specific rejection and no new field or ledger posting.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
