# Stage 2 - Seeded opening

Entity: `npc-willow` (Willow Creek Apiary). Fixed configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Evidence basis: source-first read; nothing here is `runtime-probed`.

**Question.** `competitorOpeningEconomics` derives its opening position from the shared seed, not from live farm state.

## Evidence matrix

| Gate / claim | Exact symbol or path | Class | Verdict |
|---|---|---|---|
| Opening economics read the seed and the definition only | `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` (lines 57-79) | source-verified | pass |
| Jitter is a stable hash, not an RNG stream | `src/farmbench/engine/competitor-arena.ts#competitorJitter` (lines 51-54) | source-verified | pass |
| Same seed reproduces the rival | `src/farmbench/core/canonical.ts#canonicalHash` + `competitorJitter` | source-verified | pass |
| No live farm state is read at opening | `src/farmbench/engine/facade.ts#createRun` lines 197-205; `competitorState` lines 81-101 | source-verified | pass |
| Opening bounded | `noise in [-1,1]` -> NAV ±2%, standing 50±5, cash 22% of NAV for `conservative` | source-verified (arithmetic) | pass |
| Runner and engine agree at opening | `src/farmbench/runner/competitors.ts#competitorFarm` (lines 48-68) calls the same helper | source-verified | pass |

## Complete trace

1. `src/farmbench/engine/facade.ts#createRun` resolves the config, builds the starting state and then, because `catalog.competitors` is present, sets `state.competitors = createCompetitorArenaState(catalog.competitors, options.seed)` (lines 197-205). The seed is the run seed; it is not read from a field, herd or ledger.
2. `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState` (lines 153-169) rejects an empty seed, maps each definition through `competitorState`, and opens seven elevator slots.
3. `competitorState` (lines 81-101) calls `competitorOpeningEconomics(definition, seed)` and copies `navCents`, `standing`, `cashCents`, plus catalog `acres`, `crop_ids`, `labour_crew`, `machine_count`, `contractor_capacity_pct`. `lastActionYearIndex`/`lastActionDay` open at `0/1`.
4. `competitorOpeningEconomics` computes `noise = competitorJitter("<seed>:<id>")`, then `navCents = max(0, round(starting_nav_cents * (1 + noise*0.02)))`, `standing = round(50 + noise*5)`, and `cashCents = round(navCents * (behaviour === 'aggressive' ? 0.12 : 0.22))`.
5. `competitorJitter` hashes the canonical object `{ competitorJitter: key }` with `canonicalHash` and maps the first 48 bits to `[-1, 1]`. It is a pure function with no RNG state.
6. `src/farmbench/runner/competitors.ts#createCompetitorArena` / `competitorFarm` (lines 71-86, 48-68) reproduces the same opening values through the same helper, so a runner preview and an engine opening cannot disagree on day 0.

## Source-derived arithmetic for `npc-willow` (seed `1`, not runtime-probed)

`starting_nav_cents` is 52,000,000 and `behaviour` is `conservative`.

- Bounds from source: `noise in [-1,1]` gives NAV in **[50,960,000, 53,040,000]** cents, standing in **[45, 55]**, cash in **[11,211,200, 11,668,800]** cents.
- Recomputed from the documented canonical hash outside the engine (SHA-256 of `farmbench-canonical-json-v1\0` + canonical JSON): `noise ≈ -0.983925`, NAV ≈ **50,976,718** cents, standing **45**, cash ≈ **11,214,878** cents. Seed `3` gives `noise ≈ 0.907666`, NAV ≈ 52,943,973, standing 55. These are arithmetic consequences of the source formula, not an engine execution.

## Verdict

**Pass.** The opening is a deterministic function of the shared seed and the catalog row. It reads no live farm state. The only caveat is that the engine arena state does not persist the seed (see NW-17, stage 3), so later daily jitter cannot use it.

## Findings

None for the opening itself. NW-17 (seed-independent daily path) is recorded under stage 3.
