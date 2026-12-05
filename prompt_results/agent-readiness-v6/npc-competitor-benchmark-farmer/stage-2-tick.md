# Stage 2 — Tick

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | Tick system, not a tool: `createCompetitorSystem` (`engine/competitor-arena.ts:172-178`, name `competitors`) |
| Reachable | Pass | Wired at session open `runner/dispatcher.ts:472-476` and in facade defaults `engine/facade.ts:315-317`, both conditional on `catalog.competitors !== undefined` |
| Executed | Pass | `advanceCompetitorArenaState:259-327`: idempotence guard on (yearIndex,day) `:269-274`; NAV floored 0 `:297-300`; cash half-rate `:304-307`; 7-day slots rebuilt preserving `farmBookedUnits` `:317-322` |
| Effective | Partial | Live engine return = `DAILY_RETURN_BPS[behaviour]` (2/3/5) + custom-work ≤20 + capacity ≤20 + phaseNoise (`:278-296`). Runner lane `advanceCompetitorArena` (`runner/competitors.ts:97-137`) uses only base + price-strength — divergent formulas (F109-02 note) |
| Observable | Pass | `lastUpdateYearIndex/Day` stamped `:323-325`, surfaced by `get_competitors` |
| Settled/durable | Pass (source) | State returned immutably; slot ids `SLOT-<year>-<day>` modulo-365 (`:129-132`) survive year boundary by design comment `:103-109` |
| Repeatable | Pass (source) | Deterministic jitter `competitorJitter:51-54` keyed seed/id/year/day; no RNG-stream consumption |

## Trace

`createSession`/`createRun` → `createStandardSystems({competitors: createCompetitorSystem(...)})` → per-tick `TickSystem.run(state, {completedClock})` → `advanceCompetitorArenaState(state, catalog, completedClock)` → new `state.competitors` → Night/observation unchanged (arena read by tools/views) → ledger: none (NPC cash/NAV are arena fields, never farm ledger) → NAV: farm `computeNav` occupancy adjustment reads slots (`scoring.ts:1000-1007`).

Duplicate-booking guard is day-granular: multiple phase ticks within one completed day return state unchanged after first (`:269-274`). No evidence of double ticking (source-verified wiring); runtime count not re-probed.
