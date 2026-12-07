# Stage 05 — Operation, capacity, fuel and refuel

**Stage question:** Does the 3 m width and deep draft work more slowly and burn more tractor diesel, with no phantom subsoiler fuel?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Capacity from 3 m width and 5 kph | `tools/registry-work-orders.ts:900-990`; `equipment.json:357-381` | source-verified | true |
| Diesel 120¢/L + 15¢ delivery | `engine/fuel-pricing.ts:21-23` | source-verified | true |
| Bulk 2%/5%, 5 L reserve | `engine/fuel-pricing.ts:15-18`; `engine/machinery.ts:1298` | source-verified | true |
| Deep draft fuel uplift | `engine/machinery-system.ts:967-985` | source-verified | true |
| Tankless implement burns no on-board fuel | `engine/machinery-system.ts:887` | source-verified | true |
| Fuel posted per order | `engine/scheduler/index.ts:1924` | source-verified | true |

## Trace

`start_work_order` -> plan from 3 m/5 kph -> scheduler progress -> `workOrderFuelBurnL` (tractor, includes `regimeFuelUplift` with `deepTillFuelUpliftPct`) -> `postWorkOrderCosts` -> Night tank draw -> persisted.

## Specifics and gaps

- High draft is expressed as lower speed (5 kph vs the 6 kph fallback) plus the capped deep fuel uplift; the subsoiler itself has no tank.
