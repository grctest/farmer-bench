# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_field_status`, `get_machinery_status`, `get_action_capacity`, `get_work_orders` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - maturity, trafficability, machine condition, settings state project from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Capacity readout derives from the same resources dispatch uses | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `lat.md/scheduler.md#Crew capacity caveat` | SV |
| Machine status exposes condition/fuel/service | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | SV |
| Field status exposes stage/trafficability | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | SV |
| Work orders expose paused/active state | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | SV |

## Trace

- Tools: read-only.
- Availability: none.
- Handler mutation: none.
- Night: none.
- Persisted state: fields, machines, orders.
- Observation: status slices.
- Ledger/NAV: none.
- Rejection/recovery: unknown ids rejected.

## Notes

The orientation reads are the only way to see persisted machine settings before a harvest order.
