# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_harvest` (status action), `get_field_status`, `get_action_capacity`, `get_machinery_status`, `get_contractor_market` registered |
| Reachable | Pass - M/A/E |
| Executed | Pass (source) - status reads the persisted seam |
| Effective | Pass (source) - cart/crew records and alerts project from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a - read |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Status lists persisted carts/crews | `src/farmbench/tools/registry/harvest-logistics.ts` (lines 116-117) | SV |
| Alerts join the observation tail | `src/farmbench/engine/observe-views.ts:5058` (`harvestLogisticsAlerts`) | SV |
| Capacity readout is shared with dispatch | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | SV |
| Booking records are bounded (8 crews, 12 carts) | `src/farmbench/engine/harvest-logistics.ts#MAX_CUSTOM_CREWS`, `#MAX_CART_ASSIGNMENTS` | SV |

## Trace

- Tool: `manage_harvest action=status` (M/A/E).
- Availability: none.
- Handler mutation: none.
- Night: none.
- Persisted state: `extendedSystems.harvestLogistics`.
- Observation: logistics alerts.
- Ledger/NAV: none.
- Rejection/recovery: n/a.

## Notes

Status is honest about being a record view; it does not imply the records consume capacity.
