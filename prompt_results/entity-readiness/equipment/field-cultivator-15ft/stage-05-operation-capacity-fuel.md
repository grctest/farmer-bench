# Stage 05 — Operation, capacity, fuel and refuel

**Stage question:** Does the 4.6 m width govern acres/day, operator-hours and tractor diesel, with no phantom cultivator fuel?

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
| Capacity uses catalog width of bound implement | `tools/registry-work-orders.ts:900-990` | source-verified | true |
| No published speed -> 6 kph fallback | `tools/registry-work-orders.ts:373`, `:970-978` | source-verified | true |
| Diesel 120¢/L + 15¢ delivery | `engine/fuel-pricing.ts:21-23` | source-verified | true |
| Bulk 2%/5%, 5 L reserve | `engine/fuel-pricing.ts:15-18`; `engine/machinery.ts:1298` | source-verified | true |
| Tankless implement burns no on-board fuel | `engine/machinery-system.ts:887` | source-verified | true |
| Fuel posted per order | `engine/scheduler/index.ts:1924` | source-verified | true |

## Trace

`start_work_order` -> plan `areaRateAcH` from 4.6 m -> scheduler progress -> `workOrderFuelBurnL` (tractor) -> `postWorkOrderCosts` -> Night tank draw -> persisted.

## Specifics and gaps

- The cultivator row has `fuel_capacity_l: null`, so it never enters the on-board fuel regime; the tractor pays.
