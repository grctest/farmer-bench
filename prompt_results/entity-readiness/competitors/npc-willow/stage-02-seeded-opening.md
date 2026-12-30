# Stage 2 — Seeded opening

## Scope

`competitorOpeningEconomics` derives its opening position from the shared seed, not from live farm
state.

## Status

**Functional** (source-verified). Opening economics are a pure function of the catalog definition
and the run seed.

## Evidence matrix

| Gate | Result | Symbol / evidence | Class |
|---|---|---|---|
| Deterministic jitter from canonical hash | pass | `competitorJitter` (`competitor-arena.ts:157`) — `canonicalHash({competitorJitter: key})` mapped to `[-1,1]` | source-verified |
| Seed-derived opening NAV / standing / cash | pass | `competitorOpeningEconomics` (`competitor-arena.ts:163–185`): `noise = jitter(seed:id)`, NAV × (1 ± 2%), standing 50 ± 5, cash = 22% of NAV (conservative) | source-verified |
| No live farm state read | pass | the function body references only `definition` and `seed`; none of the 60+ `FarmState` fields | source-verified |
| Called at run open | pass | `competitorState` (`competitor-arena.ts:187–207`) → `createCompetitorArenaState` (`:312`) → `facade.ts:200–207` `createRun` | source-verified |
| Reproducible per seed | pass | committed tests `enh-competitor-arena-authority.test.ts` "opening economics are deterministic per seed" and "advancement is deterministic…" | committed-artifact (not executed) |
| Same seed ⇒ same rival in every lane | pass | jitter is a canonical hash, not a seeded RNG stream, so engine tick and runner preview share it (`advanceCompetitorDayEconomics` jitter key `sharedMarketId:id:year:day`) | source-verified |

## Values for `npc-willow`

- `behaviour: conservative` → cash share 0.22 of opening NAV.
- `starting_nav_cents: 52_000_000`; opening NAV = `round(52_000_000 × (1 + noise × 0.02))` with
  `noise = competitorJitter(`${seed}:npc-willow`)`.
- `standing = round(50 + noise × 5)`.
- `cashCents = round(navCents × 0.22)`.

## Complete trace

1. `createRun` receives `options.seed` and `catalog.competitors`.
2. `createCompetitorArenaState(catalog.competitors, options.seed)` calls
   `competitorState(definition, seed)` for each of the four rows (including `npc-willow`).
3. `competitorState` calls `competitorOpeningEconomics(definition, seed)` and writes
   `navCents`, `standing`, `cashCents` plus static catalog fields.
4. `elevatorSlots(catalog, 0, 1)` builds the opening rolling seven-day window from all four
   definitions (see stage 3/4).
5. Opening arena is persisted as `state.competitors` and hashed/validated as part of the state.

## Caveats

- The file header comment says competitors "never read the farm seed"; in fact the opening uses the
  shared run seed by design (the prompt's intent). This is a stale comment, not a behavioural
  defect, and is left out of the findings score.
- Runtime determinism was not probed; the determinism statement rests on source + committed tests.
