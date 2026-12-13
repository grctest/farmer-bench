# Stage 13 - Event-driven durability of the relationship

Stage verdict: **Fully functional** technically.

Every named event mutates persisted neighbour or reputation state, and both read tools reflect it on the next tick and across the year boundary.

## Trace

| Event | Mutation (source-verified) |
|---|---|
| New complaint | `neighbour.complaints + 1`, standing delta, `lastInteraction*`, reputation record (community.ts:650-678). |
| Trade | cash + inventory + standing +1, reputation mirror (registry/community.ts:157-169, 925-1050). |
| Lend/borrow | `communityEquipmentLoans` record, `onLoanTo`, cash fee (registry/community.ts:1160-1285). |
| Return | loan `returned`, `onLoanTo` cleared, standing +5 if on time (1286-1370). |
| Donation | food-bank intake record with transfer id, standing points, NAV neutralizer (1380-1500; community.ts:335-390). |
| Next-tick readout | `get_community` reads `state.neighbours`; `get_reputation` reads `state.reputation` (registry/community.ts:417-505). |
| Year boundary | Standing and complaint counts live on `NeighbourState`; `lastInteractionDay` wraps with modulo 365 (community.ts:588); NPC arena slots roll with a modulo-365 day. |
| Adjacency | 0.8 km < `DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM` 1.5 and corn matches the sprayed crop, so Hansen is a genuine drift party (community.ts:685-734). |

## Findings

None.
