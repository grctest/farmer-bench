# Stage 1 — Opening

`competitorOpeningEconomics` and `competitorBookedUnits` are supposed to seed every competitor once from catalog and shared seed.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Competitor definitions come from `context.catalog.competitors` (`src/farmbench/tools/registry/advanced-systems.ts:2427-2432`). | source-verified |
| Reachable | Arena state created at run open: `createCompetitorArenaState` (`src/farmbench/engine/facade.ts:200`); the tick system is wired at `src/farmbench/runner/dispatcher.ts:421` and `src/farmbench/engine/facade.ts:317`. | source-verified |
| Executed | `competitorState` seeds each competitor via `competitorOpeningEconomics` (`src/farmbench/engine/competitor-arena.ts:81-101`). | source-verified |
| Effective | Opening NAV/standing/cash derive from catalog starting NAV plus deterministic jitter (`competitor-arena.ts:57-79`). | source-verified |
| Booked units | `competitorBookedUnits` = elevator share from published contractor pct (`competitor-arena.ts:24-38`); slots seeded (`:110-168`). | source-verified |
| Deterministic | `competitorJitter` is a stable hash of `seed:id` (`competitor-arena.ts:50-54`). | source-verified |

## Trace

- Source symbols: `competitor-arena.ts#createCompetitorArenaState`, `#competitorState`, `#competitorOpeningEconomics`, `#competitorBookedUnits`.
- No shadow actor: the arena is the only competitor container; `state.competitors`.
- Evidence class: source-verified.
