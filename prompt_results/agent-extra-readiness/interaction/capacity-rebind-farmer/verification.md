# Verification - capacity-rebind farmer

## Fixed setup

- Project: `/workspace/farmer-bench`, current working tree.
- Ruleset: forced `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: canonical `standard`.
- Seed and horizon for any future probe: `--seed 1`, 365 days / 1,460 ticks.
- Runtime: **not re-probed**. No app, dispatcher probe, model provider or test
  suite was run.

## Verified (source-verified)

| Claim | Evidence |
|---|---|
| Resources recomputed from state each call | `src/farmbench/engine/scheduler/capacity.ts:362-425` |
| Live callers of `capacityResourcesForState` | `scheduler/index.ts:700`, `:2219`; `runner/dispatcher.ts:408`, `:1460`; `observe-views.ts:1663`, `:4667`; `engine/herd-work.ts:210`; `tools/registry/animal-care.ts:174`, `:471`; `tools/registry/scheduler.ts:199`; `tools/registry-work-order-activation.ts:152`; `tools/registry-work-order-zones.ts:274`; `tools/registry-work-orders.ts:2550` |
| Crew = 1 + employed; machines = serviceable - grounded; trucks = serviceable | `capacity.ts:367-418` |
| `base` overridden for crew/trucks, machines only with empty fleet | `capacity.ts:405-418` |
| `phaseCapacity` derives hours from resources | `capacity.ts:476-533` |
| `phaseCapacity` live callers | `scheduler/index.ts:737`, `:2233`; `engine/herd-work.ts:214`; `observe-views.ts:1663`; `tools/registry/scheduler.ts:211`; `tools/registry-work-order-activation.ts:1029`; `tools/registry/animal-care.ts:469`; `runner/dispatcher.ts:406` |
| Machine purchase persists delivery stamps | `tools/registry/machinery.ts:1177-1179`, `:1244-1252` |
| Delivery gates capacity | `engine/machinery.ts:747-755`; `capacity.ts:391-398` |
| Hire persists workers and caps headcount | `tools/registry/labor.ts:316-343` |
| Contractor bookings are a separate pool; work is applied as synthetic complete orders | `engine/contractor-capacity.ts`; `tools/registry/machinery/hire-contractor.ts:948-957`, `:1017-1023` |
| Session stores capacity resources | `runner/dispatcher.ts:391`, `:415`, `:447`, `:1460-1462` |
| Boot-time `phaseCapacity` result discarded | `runner/dispatcher.ts:406-409` |
| Defaults constant | `capacity.ts:86-90` |

## Not verified

- A fixed-seed before/after dispatch-count comparison.
- A full 365-day season with a capacity purchase and end-of-year NAV.
- Any runtime claim about contractor orders in the queue.
- That capacity purchases are profitable (out of lens).

## Queries used

```
rg "capacityResourcesForState|phaseCapacity|DEFAULT_CAPACITY_RESOURCES" src tests
rg "capacityResources" src/farmbench/runner/dispatcher.ts
rg "'CONTRACTOR'" src/farmbench
rg "availableYearIndex|machineDelivered|leadTimeDays" src/farmbench
rg "hire_worker|buy_machine" src/farmbench/tools/registry
rg "bookContractor|contractorPoolCrewDays" src/farmbench
```
