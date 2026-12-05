# Stage 1 — Orientation

**Gate verdict: functional in source.** Harvest readiness, capacity slots, machinery status, contractor-market quotes and harvest-logistics records are readable before acting.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:458` | source-verified |
| `get_action_capacity` | `schedulerToolEntries` (`src/farmbench/tools/registry/scheduler.ts:188`) backed by `capacityResourcesForState` (`engine/scheduler/capacity.ts:365`), `phaseCapacity` (`:485`), `availableCrewHours` (`:629`), `schedulableCrewSlots` (`:692`) | source-verified |
| `get_machinery_status` | `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:628`) | source-verified |
| `get_contractor_market` | `machinery.ts:1918`; quotes from `contractorWeekQuote` (`engine/contractor-capacity.ts:311`) and pool math `contractorPoolCrewDays` (`:121`) | source-verified |
| `manage_harvest action=status` | `src/farmbench/tools/registry/harvest-logistics.ts:110-126` returns carts, crews, straw fates and alert ids | source-verified |
| Registration | `harvestLogisticsToolEntries` spread into `orderedTools` (`tools/registry.ts:138`) | source-verified |
| Availability | `manage_harvest` is `field_work`, phase `M/A/E` (`harvest-logistics.ts:26-28`); `hire_contractor` additionally gated by `externalLaborAllowed` (`registry.ts:757`, `hire-contractor.ts:194`) | source-verified |
| Advisory-vs-capacity | `get_contractor_market`/capacity reads are state-derived; cart/crew records do **not** raise scheduler slots (`capacityResourcesForState` derives crew from hands and machines from the fleet only) | source-verified |

## Notes

- `manage_harvest action=status` reports `alerts` only as ids (`harvest-logistics.ts:123`); the alert text and severity are published through `buildObservation` (`engine/observe-views.ts:3413`).
