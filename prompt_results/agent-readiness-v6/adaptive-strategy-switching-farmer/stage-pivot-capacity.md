# Stage 4: Pivot B - acquire capacity

Acquire land, labour, machinery and activate work on the same run.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `create_lease`/`buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`, `plant_field`, `get_action_capacity`. |
| Schema | tool-specific; ids and quantities. |
| Registration/availability | `leasesToolEntries`, `landAuctionsToolEntries`, `laborToolEntries`, `machineryToolEntries`, `fieldWorkToolEntries`. |
| Handler | materializes fields, workers, machines; scheduler qualifies orders. |
| Engine mutation | new fields/workers/machines; work order active. |
| Scheduler/Night caller | `runScheduler` (`engine/scheduler/index.ts`). |
| Persisted state/invariants | `assertStateInvariants`; `assertLandEnterpriseState`. |
| Observation/alert | capacity readouts. |
| Ledger/NAV | cash/lease liabilities; machine assets. |
| Source symbol | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `src/farmbench/engine/scheduler/index.ts#runScheduler`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: exact public names.
2. Registration: single per name.
3. Availability: cash and domain prerequisites.
4. Handler: validates cash and materializes ids.
5. Engine mutation: persisted fields/workers/machines.
6. Scheduler: newly hired hands qualify orders on the same run.
7. Invariants: safe integers, unique ids.
8. Observation: capacity tools disclose limits.
9. Ledger: one posting per acquisition.
10. Evidence: source-verified.

## Verdict

Fully functional in source. Whether a newly materialized field or worker is usable within the same day was not runtime-probed.
