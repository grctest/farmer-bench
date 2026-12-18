# Stage 2 - Seeded opening

Fixed config: seed `audit-npc-orchard-2026`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is not re-probed. A competitor is a scripted actor and must never read live farm state.

Question: does `competitorOpeningEconomics` derive cash, debt and NAV from the shared seed rather than from live farm state?

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `competitorOpeningEconomics` is exported from `src/farmbench/engine/competitor-arena.ts` and shared by the engine arena and the runner arena | source-verified | pass |
| Reachable | Called by `competitorState` (engine) and `competitorFarm` (runner) at arena creation, before any tick | source-verified | pass |
| Executed | `competitorJitter(key)` = `(parseInt(sha256-canonical({competitorJitter:key}).slice(0,12),16) / 2^48) * 2 - 1` | source-verified | pass |
| Effective | NAV = `round(starting_nav_cents * (1 + noise * 0.02))`, standing = `round(50 + noise*5)`, cash = `round(NAV * (aggressive ? 0.12 : 0.22))`; no farm input | source-verified | pass |
| Observable | `get_competitors` publishes the resulting `navCents`, `cashCents`, `standing` per row; the seed itself is never published | source-verified | pass |
| Repeatable | Same seed + same catalog id -> same hash -> same noise in every lane | source-verified | pass |

## Full trace

| Step | Public surface | Catalog row | Handler / symbol | Engine mutation | Observation | Ledger / NAV effect | Evidence class |
|---|---|---|---|---|---|---|---|
| Hash draw | (internal) | `npc-orchard` | `src/farmbench/engine/competitor-arena.ts#competitorJitter` | none | none | none | source-verified |
| Opening | `createRun` / `get_competitors` | `npc-orchard` | `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` | writes `NpcCompetitorState.navCents`, `cashCents`, `standing` | three published fields | none to the farm ledger | source-verified |
| State row | (internal) | `npc-orchard` | `src/farmbench/engine/competitor-arena.ts#competitorState` | `acres: 180`, `cropIds`, `labourCrew: 2`, `machineCount: 3`, `contractorCapacityPct: 20`, `lastActionYearIndex: 0`, `lastActionDay: 1` | `publicCompetitorRows` | none | source-verified |
| Runner twin | (no live caller) | `npc-orchard` | `src/farmbench/runner/competitors.ts#createCompetitorArena` -> `competitorFarm` | none (pure value) | tests/validity exports only | none | source-verified |

## Source-derived bounds for `npc-orchard`

Because `noise ∈ [-1, 1]` and `starting_nav_cents = 165,000,000`:

| Quantity | Formula | Exact bounds |
|---|---|---|
| NAV | `round(165,000,000 * (1 + 0.02*noise))` | 161,700,000 .. 168,300,000 cents |
| Standing | `round(50 + 5*noise)` | 45 .. 55 |
| Cash (balanced -> 22%) | `round(NAV * 0.22)` | 35,574,000 .. 37,026,000 cents |

These are bounds, not the value for the chosen seed: the seed-specific noise would require executing `canonicalHash`, which this audit did not do (no runtime probe). The bounds hold for every seed, including `audit-npc-orchard-2026`.

## Notes

- No farm state is an input: the function signature is `(definition, seed)` and the only `state` read anywhere in `advanceCompetitorArenaState` is `state.competitors` (arena) and the clock. A competitor never reads fields, inventory, cash or the farm's private archive.
- The opening does not post to the farm ledger and does not enter the farm's NAV. The only farm-NAV link from the arena is `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents`, which reads elevator slots, not the competitor NAV rows (see stage 4 / NO-10).
- The engine arena stores no `behaviour` field; the tick resolves behaviour from the competitor catalog by id, and the catalog hash is pinned at restore, so a replay cannot silently change the orchard's return class.
- The runner twin (`createCompetitorArena`) has no production caller (NO-05); its opening economics are nonetheless identical because both call the same `competitorOpeningEconomics`.

**Verdict: Fully functional.**
