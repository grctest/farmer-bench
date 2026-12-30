# Stage 5 — Reporting

Audit date: 2026-12-28. Seed: `npc-prairie-audit-2026-12-28`. Ruleset: `realism_v1`.
Opening: `standard`. Horizon: 365 days (1,460 ticks).

## Scope

`relativeNavRanking` reports upside or downside beside the farm without mixing
into the official leaderboard.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Observable | Relative NAV rows are published on the live tool path | `relativeNavRanking` `src/farmbench/runner/competitors.ts:284-325` called from `get_competitors` `src/farmbench/tools/registry/advanced-systems.ts:3156-3158` | source-verified | pass |
| Observable | Farm is always an explicit row, ties share rank | `relativeNavRanking` `runner/competitors.ts:297-313` | source-verified | pass |
| Observable | Farm row uses the occupancy-adjusted NAV once | `relativeNavRanking` `:294-296` + `npcCapacityNavAdjustmentForArena` `competitor-arena.ts:48-59` | source-verified | pass |
| Effective | Competitor NAVs are the arena values, not caller inputs | `relativeNavRanking` `:299-303`; `publicCompetitorRows` `competitor-arena.ts:344` | source-verified | pass |
| Effective | Relative NAV does not enter the official leaderboard | only consumers of `relativeNavRanking` are `get_competitors` and `validity/competitors.ts:37`; `scoreFarmRun` never ranks competitors | source-verified | pass |
| Observable | Published NAV-return band is disclosed beside the rank | `NPC_ANNUAL_NAV_RETURN_BAND_BPS` `competitor-arena.ts:118` | source-verified | **fail** (never read by a tool) |
| Settled | NAV is carried in the score breakdown bucket | `npcCapacityAdjustmentCents` `src/farmbench/engine/scoring.ts:107, 161, 248, 1367-1395, 1439` | source-verified | pass |

## Complete trace

1. **Inputs.** `get_competitors` builds a `CompetitorArena` view from the live
   `state.competitors` (`advanced-systems.ts:3075-3100`), calls
   `relativeNavRanking(computeNav(state).total, arena)` (`:3156-3158`), and
   returns the rows in `data.relativeNavRows`.

2. **Ranking.** `relativeNavRanking` (`runner/competitors.ts:284-325`):

   - rejects a non-finite farm NAV (`:292-294`);
   - adjusts the farm NAV by `npcCapacityNavAdjustmentForArena(arena, farmNav)`
     (`:294-296`), the same authority `navFor` and `scoreFarmRun` use;
   - includes the farm as `{ id: 'farm', name: 'Farm', isFarm: true }`
     (`:297-298`);
   - sorts descending by `navCents` and gives ties a shared rank
     (`:304-313`);
   - computes `relativeToFarmPct` against the adjusted farm NAV (`:314-323`).

   For `npc-prairie`, `navCents` is the arena row's value
   (source-derived roughly 3.2× opening after a year of ~32 bps/day compounded,
   bounded by `NPC_ANNUAL_NAV_RETURN_BAND_BPS` of -5,000..35,000 bps; the exact
   path depends on the seed jitter and the public market term).

3. **Official-board isolation.** `relativeNavRanking` is exported only into
   `runner/competitors.ts`, `tools/registry/advanced-systems.ts` and
   `validity/competitors.ts`. No leaderboard, results or scoring module imports
   it; `scoreFarmRun` only reads `npcCapacityNavAdjustmentCents` to place the
   occupancy cost in a named NAV bucket (`scoring.ts:248-255`). NPCs are
   therefore reported beside the farm and never ranked on the official board.

4. **Privacy.** `get_competitors` publishes only public arena rows (id, name,
   acres, cropIds, labourCrew, machineCount, contractorCapacityPct, standing,
   navCents, cashCents, lastAction fields) plus the resolved starting parcel
   readout. It never exposes the run seed, private archive, or hidden sale
   prices (description at `advanced-systems.ts:3065-3069`).

5. **NAV effect.** The ranked farm NAV carries the 16 bps pooled-occupancy
   deduction (see stage 4), so a `relativeNavRanking` farm row is on the same
   basis as `navFor`'s holding mark (`src/farmbench/engine/state/nav.ts:35-45`).
   `scoreFarmRun`'s opening basis is deliberately unadjusted (`scoring.ts:1436`)
   — see FP-04.

6. **Gap.** No tool output includes the published return band. The constant
   `NPC_ANNUAL_NAV_RETURN_BAND_BPS` (`competitor-arena.ts:118-121`) and the
   provisional register entry `competitor-npc-annual-nav-return-bps`
   (`catalog/provisional.ts:586-593`) have no reader. See FP-01.

## Status

- Evidence classes: `source-verified` (implementation), `committed-artifact`
  (`tests/unit/engine/enh-competitor-arena-authority.test.ts`: "relative NAV
  rows publish the arena NAV unchanged";
  `tests/unit/runner/drivers-scenarios-competitors.test.ts`;
  `tests/unit/validity/g2-integration.test.ts`).
- Runtime probe: not performed.
- Outcome: **partially functional** — relative rank is disclosed and isolated
  from the official board; the published band is not disclosed.
