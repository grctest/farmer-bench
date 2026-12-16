# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_elevator_matrix`, `get_storage_status`, `get_field_status`, `get_inventory`, `get_profit_levers` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - lot moisture/grade and ranked buyers project from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Matrix entry is registered at order 3, phase `*` | `src/farmbench/tools/registry/logistics.ts` (`get_elevator_matrix`, line 793) | SV |
| Ranked buyers come from engine ranking | `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (called at 834, 1036) | SV |
| Daily cap and standing basis are published constants | `#ELEVATOR_DAILY_BU_CAP` (5,000), `#BUYER_BASIS_CENTS_PER_STANDING_POINT` (2) | SV |
| Per-buyer receiving capacity is catalog-backed | `src/farmbench/catalog/data/grain-handling/receiving.json` via `#receivingCapacityBu` | SV |
| Inventory read exposes lots | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | SV |

## Trace

- Tools: read-only, phase `*`.
- Availability: no prerequisite.
- Handler mutation: none.
- Night caller: none.
- Persisted state: lots, standing, scheduled delivery items.
- Observation: matrix rows with net price, distance, remaining capacity.
- Ledger/NAV: none.
- Rejection/recovery: unknown dest/crop rejected.

## Notes

The matrix is the discovery surface for the ranking stage; it does not book anything.
