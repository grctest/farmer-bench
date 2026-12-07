# Stage 1: Identity and catalog

**Verdict: PASS.** `neighbour-town` is a real catalog row (`town`, 2.5 km south), is materialized into persisted state, and has a seeded `neighbour:neighbour-town` reputation key.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Catalog id exists | PASS | `src/farmbench/catalog/data/community/neighbours.json:50-60` (`id: neighbour-town`) | source-verified |
| Town 2.5 km south | PASS | same row: `kind: town`, `distance_km: 2.5`, `bearing: south` | source-verified |
| Donation-kind member | PASS | `DONATION_COUNTERPARTY_KINDS = ['food_bank','town']` (`src/farmbench/engine/community.ts:94-97`) | source-verified |
| Persisted, not display-only | PASS | `createNeighbourState` (`src/farmbench/engine/community.ts:202-232`) into `state.neighbours` (`src/farmbench/engine/scenario.ts:805`) | source-verified |
| Reputation key | PASS | scenario seeds `neighbour:<id>` (`src/farmbench/engine/scenario.ts:806-810`); key builder `src/farmbench/engine/community.ts:920-922` | source-verified |

## Trace

- Public tools: `get_community` (`src/farmbench/tools/registry/community.ts:475-490`), `get_reputation` (`:406-470`), `donate` (`:1343-1563`).
- Registration: `communityToolEntries`, domain community.
- Handler: `communityReport` (`src/farmbench/engine/community.ts:476-567`); `counterpartyKindForNeighbour` (`:113-119`).
- Engine mutation: none on read.
- Persisted state: `NeighbourState` and reputation map.
- Observation: neighbour list and reputation list (`src/farmbench/engine/observe-views.ts:3699-3708`).
- Ledger / NAV: stage 8.
