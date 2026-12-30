# Stage 2 — Seeded opening

Audit date: 2026-12-28. Seed: `npc-prairie-audit-2026-12-28`. Ruleset: `realism_v1`.
Opening: `standard`. Horizon: 365 days (1,460 ticks).

## Scope

`competitorOpeningEconomics` derives opening cash, debt and NAV from the shared
seed, never from live farm state.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Reachable | Arena is created at run open from the run seed | `createRun` `src/farmbench/engine/facade.ts:146`; arena branch `:200-208` | source-verified | pass |
| Reachable | Arena creation requires a non-empty seed and rejects an empty one | `createCompetitorArenaState` `src/farmbench/engine/competitor-arena.ts:312-317` | source-verified | pass |
| Executed | Opening economics are a pure function of (definition, seed) | `competitorOpeningEconomics` `competitor-arena.ts:163-184` | source-verified | pass |
| Executed | Jitter is a deterministic canonical hash | `competitorJitter` `competitor-arena.ts:157-160` | source-verified | pass |
| Executed | Opening never reads farm state | `competitorOpeningEconomics` parameters are `(definition, seed)` only; `createCompetitorArenaState` reads `catalog.competitors` and `seed` only | source-verified | pass |
| Executed | Runner twin uses the same opening helper | `createCompetitorArena` `src/farmbench/runner/competitors.ts:75-95` → `competitorOpeningEconomics` `:56` | source-verified | pass |
| Settled | Opening lands in persisted arena state and state hash | `NpcCompetitorState` written at `competitor-arena.ts:321`; `stateHash` = `canonicalHash(state)` `src/farmbench/engine/facade.ts:447` | source-verified | pass |
| Repeatable | Same seed yields identical arena, different seed yields different NAV | `competitorJitter` + `competitorOpeningEconomics` | source-verified; committed-artifact (`tests/unit/engine/enh-competitor-arena-authority.test.ts`: "opening economics are deterministic per seed") | pass |

## Complete trace

1. **Catalog row.** `npc-prairie` at
   `src/farmbench/catalog/data/competitors/competitors.json:31-45` supplies
   `starting_nav_cents = 780000000` and `behaviour = aggressive`.

2. **Arena handler.** `createCompetitorArenaState(catalog, seed)`
   (`competitor-arena.ts:312-328`) maps each definition through
   `competitorState(definition, seed)` (`:187-211`), which calls
   `competitorOpeningEconomics(definition, seed)`.

3. **Engine mutation.** `competitorOpeningEconomics`
   (`competitor-arena.ts:163-184`):

   ```text
   noise    = competitorJitter(`${seed}:${definition.id}`)     // [-1, 1]
   navCents = round(starting_nav_cents * (1 + noise * 0.02))   // ±2%
   standing = round(50 + noise * 5)                             // 50 ± 5
   cashCents = round(navCents * (aggressive ? 0.12 : 0.22))    // 12% for npc-prairie
   ```

   `competitorJitter` (`:157-160`) hashes `{ competitorJitter: key }` with
   `canonicalHash` and maps the first 48 bits into `[-1, 1]`.

   Source-derived for `npc-prairie` (seed `npc-prairie-audit-2026-12-28`):

   - `navCents` in `[764,400,000, 795,600,000]` ($7.8M ± 2%)
   - `standing` in `[45, 55]`
   - `cashCents` in `[91,728,000, 95,472,000]` (12% of NAV)
   - `lastActionYearIndex = 0`, `lastActionDay = 1`

4. **Run-open wiring.** `createRun` (`facade.ts:146-221`) builds the starting
   state, then when `catalog.competitors !== undefined &&
   options.competitors !== false` sets
   `state.competitors = createCompetitorArenaState(catalog.competitors, options.seed)`
   (`facade.ts:200-208`). The same seed is used by the runner
   (`createCompetitorArena`, `runner/competitors.ts:75`, invoked from the
   validity/driver surface).

5. **Observation.** `get_competitors` reads `state.competitors.competitors`
   (opening rows) and copies them through `publicCompetitorRows`. The tool also
   reads `competitorArenaSummary(state.competitors)` for aggregate acreage,
   crew and contractor share.

6. **Ledger / NAV effect.** At opening there is no ledger posting. The opening
   NAV is exposed via `navFor` / `openingNavCents`
   (`src/farmbench/engine/state/nav.ts:29-45`); the occupancy NAV bucket for
   opening is zero in `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1436`),
   which is the documented "opening mark is the start-of-run holding value"
   choice. See FP-04 for the cross-surface asymmetry.

7. **Privacy.** The opening path reads no farm state: the only inputs are the
   catalog definition and the run seed. This honours the scripted-actor rule.

8. **Debt scope limit.** `NpcCompetitorState`
   (`src/farmbench/engine/state/advanced-systems-state.ts:158-171`) carries
   `navCents`, `cashCents`, `standing` and operational fields but no debt
   component, and `competitorOpeningEconomics` returns no debt. The arena starts
   from a catalog `starting_nav_cents` rather than an asset/debt decomposition.
   This is consistent with the arena's scripted-actor design and is recorded as
   a scope limitation (FP-05), not a regression.

## Status

- Evidence classes: `source-verified` (implementation), `committed-artifact`
  (`tests/unit/engine/enh-competitor-arena-authority.test.ts`,
  `tests/unit/runner/drivers-scenarios-competitors.test.ts`,
  `tests/perennial-provisional.test.ts`).
- Runtime probe: not performed.
- Outcome: **functional** (source-verified). Opening is deterministic, seed-only
  and never farm-dependent.
