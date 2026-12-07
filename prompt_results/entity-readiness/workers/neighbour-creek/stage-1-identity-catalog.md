# Stage 1: Identity and catalog

**Verdict: PASS.** `neighbour-creek` is a real catalog row, is materialized into persisted state, and has a seeded reputation key. It is not a hard-coded display name.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Catalog id exists | PASS | `src/farmbench/catalog/data/community/neighbours.json:40-49` (`id: neighbour-creek`) | source-verified |
| Named water body 0.4 km south | PASS | same row: `kind: water_body`, `distance_km: 0.4`, `bearing: south`, `water_body: true` | source-verified |
| State persisted, not display-only | PASS | catalog row is turned into `NeighbourState` by `src/farmbench/engine/community.ts:202-232` (`createNeighbourState`) and stored on `state.neighbours` (`src/farmbench/engine/scenario.ts:805`) | source-verified |
| Reputation key exposed | PASS | scenario seeds `neighbour:${neighbour.id}` for every neighbour, so `neighbour:neighbour-creek` exists (`src/farmbench/engine/scenario.ts:806-810`); key builder is `src/farmbench/engine/community.ts:920-922` | source-verified |
| `COUNTERPARTY` lists a neighbour key | PARTIAL | `COUNTERPARTY` (`src/farmbench/engine/reputation.ts:18-42`) has no neighbour/water-body member; neighbour identity lives only in the `neighbour:<id>` namespace | source-verified |

## Trace

- Public tool/action and schema: `get_community` (`src/farmbench/tools/registry/community.ts:475-490`) and `get_reputation` with `counterpartyId: neighbour:neighbour-creek` (`:406-470`).
- Registration / availability: `communityToolEntries`, domain `community`, phase `*` (`src/farmbench/tools/registry/community.ts:402-490`).
- Handler: `communityReport` (`src/farmbench/engine/community.ts:476-567`) reads the persisted neighbour row; the `get_reputation` neighbour branch (`src/farmbench/tools/registry/community.ts:421-447`) resolves the id through `findNeighbour`.
- Engine mutation: none on read; catalog → state happens once at scenario build.
- Persisted state / invariants: `NeighbourState` on `FarmState.neighbours`; reputation map on `FarmState.reputation`.
- Observation / alert: neighbour list and `reputation` counterparty list (`src/farmbench/engine/observe-views.ts:3699-3708`).
- Ledger / NAV settlement: standing contributes to NAV via `src/farmbench/engine/scoring.ts:424-447` (see stage 8).
