# Stage 4 — Pivot B: acquire capacity

Stage verdict: Fully supported by source — new fields, workers, machines, and activated work orders enter planning/capacity on the same run, while cash gates and qualification are enforced.

## Scope

`create_lease`/`buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`; materialized fields, onboarding, scheduler qualification, and capacity prerequisites.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry-work-order-activation.ts` (`activate_work_order`) | source-verified |
| Provider schema / fallback / aliases | field/worker/machine ids via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `NO_CREW`/external-labor gates with enabling tools | source-verified |
| Handler | acquisition handlers call engine functions and post cash/debt once | source-verified |
| Engine mutation | `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`; `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`buy_land`); `src/farmbench/engine/labor.ts` onboarding; `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `machineryLeaseNight` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; unique field ids | source-verified |
| Observation | `get_action_capacity`, `get_observation`, `get_upcoming_obligations` | source-verified |
| Ledger / NAV / scoring | machinery/automation/land buckets in `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

A new lease/owned parcel materializes a plantable field; hired workers and bought machines appear in `capacityResourcesForState`, so `plant_field` and scheduler qualification can use them in the same run.

## Negative / guard path

Insufficient cash, external-labor-disabled farms, and unqualified workers return specific rejections with enabling tools; a proposed work order that cannot bind resources remains queued with `activate_work_order`.

## Source citations

- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`
- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`
- `src/farmbench/tools/registry-work-order-activation.ts`

## Findings

No stage-specific finding.
