# Stage 2 — Seeded opening

**Question:** does `competitorOpeningEconomics` derive opening cash, debt and NAV
from the shared seed only, never from live farm state?

**Verdict: Fully functional** (source-verified; no runtime probe).

**Audit record:** seed `npc-prairie-audit-2026`, ruleset `realism_v1`, canonical
`standard` opening, 365-day horizon. The seed determines the jitter draw; the
ranges below are source-derived, not drawn.

## Evidence matrix

| Gate | Catalog row / input | Arena handler | Engine mutation | Observation | Ledger / NAV effect | Exact symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|
| Exposed | `starting_nav_cents: 780000000`, `behaviour: aggressive` | `competitorOpeningEconomics(definition, seed)` | none (pure) | returned object | none | `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` | committed-artifact + source-verified | Pass |
| Reachable | run seed from `createRun` | `competitorState` ← `createCompetitorArenaState` ← `createRun` | opening arena rows | `get_competitors` rows | none | `src/farmbench/engine/facade.ts#createRun` (lines 197–205) | source-verified | Pass |
| Executed | definition + seed only | `competitorJitter(\`${seed}:${definition.id}\`)` | NAV/standing/cash computed once | persisted row | none | `competitorJitter` (lines 51–54) | source-verified | Pass |
| Effective | aggressive branch | cash = 12% of NAV (22% otherwise) | `navCents = max(0, round(start × (1 + 0.02·noise)))` | row | none | `competitorOpeningEconomics` (lines 66–78) | source-verified | Pass |
| Observable | row fields | summary | none | published | none | `#publicCompetitorRows` | source-verified | Pass |
| Repeatable | same seed + catalog | canonical SHA-256 hash of a canonical JSON string | pure function, no RNG state | identical row | none | `src/farmbench/core/canonical.ts#canonicalHash` | source-verified | Pass |

## Full trace

1. **Catalog row.** `npc-prairie` declares `starting_nav_cents: 780000000`,
   `behaviour: aggressive`, crops corn/soybean, 1,120 acres.
2. **Arena handler.** `competitorState` calls
   `competitorOpeningEconomics(definition, seed)`; this is the only opening
   authority for the persisted arena.
3. **Derivation.** `competitorJitter(key)` = `canonicalHash({ competitorJitter: key })`,
   take the first 12 hex digits, divide by `2^48`, scale to `[−1, 1)`.
   - `navCents = max(0, round(780,000,000 × (1 + 0.02·noise)))` → **[764,400,000 … 795,600,000] cents**.
   - `standing = round(50 + 5·noise)` → **45 … 55**.
   - `cashCents = round(navCents × 0.12)` (aggressive) → **≈91,728,000 … 95,472,000 cents**.
   For comparison, conservative/balanced farms use 22% cash.
4. **No live farm state.** The function signature is `(definition, seed)`; it
   cannot see fields, cash, contracts or the farm's own NAV. The same helper is
   used by the runner's `competitorFarm` (`src/farmbench/runner/competitors.ts`,
   lines 48–68), so the runner preview and the engine opening cannot diverge.
5. **Tick independence.** `advanceCompetitorArenaState` receives no seed at all;
   its daily noise key is `sharedMarketId:competitorId:year:day`
   (`competitor-arena.ts`, lines 297–300). The opening is the only seed-dependent
   part of the arena, which is why the seed cannot leak into the tick.
6. **Observation.** `get_competitors` publishes the row through
   `publicCompetitorRows`; `get_shared_market` republishes the same rows.
7. **Ledger / NAV effect.** None on the farm: the NPC's opening NAV feeds only
   the relative-NAV rows. The arena-occupancy NAV adjustment in scoring
   (`npcCapacityNavAdjustmentCents`) reads elevator slot occupancy, not the
   competitors' NAV, so the ±2% jitter never moves the farm's score.
8. **Repeatability.** `canonicalHash` sorts keys by UTF-16 code units and hashes
   canonical JSON, so the jitter is stable across processes/locales; there is no
   mutable RNG state to replay.

## Notes

- The opening values are not exposed as a "band" to the agent; only the jittered
  NAV/cash/standing. `noise` itself is returned by the helper but not persisted.
- `starting_parcel_ids` is validated at bundle assembly but never read by the
  engine (NP-16), so the opening has no land-base consequence.
- This helper is the *only* reading of the run seed in the competitor system;
  if the arena is restored from a snapshot, opening values come from the
  snapshot, not from a fresh draw (`restoreRun` clones the state).

## Limits

No call was made, so the actual jitter for `npc-prairie-audit-2026` is not
computed. The range and formula are source-verified; the exact draw would be
`runtime-probed` and is not.
