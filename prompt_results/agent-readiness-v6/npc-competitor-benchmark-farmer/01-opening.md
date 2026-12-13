# Stage 1 - Opening

`competitorOpeningEconomics` and `competitorBookedUnits` must seed every competitor once from catalog and shared seed.

## Trace

- **Exposed.** `get_competitors` (`advanced-systems.ts`, domain competitors, read-only) and `get_shared_market` report the arena; competitor definitions come from the catalog.
- **Reachable.** `createCompetitorArenaState(catalog, seed)` runs at run open and requires a non-empty seed. Each catalog competitor becomes one `NpcCompetitorState`.
- **Executed.** `competitorOpeningEconomics` derives a deterministic jitter from `${seed}:${definition.id}` (never the agent's private state), then `navCents = starting_nav_cents * (1 + noise*0.02)`, `standing = 50 + noise*5`, and cash as 12%/22% of NAV by behaviour. `competitorBookedUnits` converts the definition's `contractor_capacity_pct` into a share of the 5,000-unit elevator day.
- **Effective.** Opening values are persisted on the arena and drive later NAV paths and slot occupancy.
- **Observable.** `publicCompetitorRows` copies rows (including crop lists) so a caller cannot mutate persisted economics; `competitorArenaSummary` aggregates booked units and per-owner shares.
- **Settled.** No cash posts at opening; the seed is fixed and replay-deterministic.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Open | run open | `createCompetitorArenaState` | arena seed | `competitors` | [[src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState]] | source-verified |
| Economics | readout | `competitorOpeningEconomics` | - | nav, standing, cash | [[src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics]] | source-verified |
| Booked units | readout | `competitorBookedUnits` | - | elevator slots | [[src/farmbench/engine/competitor-arena.ts#competitorBookedUnits]] | source-verified |
| Public rows | `get_competitors` | `publicCompetitorRows` | - | - | [[src/farmbench/engine/competitor-arena.ts#publicCompetitorRows]] | source-verified |

## Result

**Fully functional.** Every competitor is seeded once from catalog and seed, deterministically. Not runtime-probed.
