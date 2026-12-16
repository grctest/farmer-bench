# Stage 2 - Destination ranking

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - ranking is part of `get_elevator_matrix`; no invented `rank_haul_destinations` tool |
| Reachable | Pass |
| Executed | Pass (source) - `rankHaulDestinations` is called by the matrix and haul handlers |
| Effective | Pass (source) - basis/premium from engine, not caller |
| Observable/recoverable | Pass - per-buyer rows and capacity |
| Settled/durable | n/a - read |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Buyer alternatives are engine-derived | `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` | SV |
| Realized destination price is engine-derived | `#destinationRealizedPriceCents` | SV |
| Ranking helper lives in the tool registry module | `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` | SV |
| Caller basis/premium are ignored at settlement | `lat.md/tool-catalog.md#Markets and logistics` (`settle_elevator` ignores caller price/basis/premium) | SV |

## Trace

- Tool: `get_elevator_matrix` (`*`).
- Availability: crop/quantity optional.
- Handler mutation: none.
- Night: none.
- Persisted state: reads market prices, standing, receiving catalog, competitor queue.
- Observation: ranked rows.
- Ledger/NAV: none.
- Rejection/recovery: n/a.

## Notes

The ranking is advisory but reads the same engine constants the booking gate uses, so an agent can plan net-of-haul revenue.
