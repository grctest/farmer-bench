# Stage 2 — Seeded opening

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

Scope: `competitorOpeningEconomics` derives cash, debt and NAV from the shared seed, not from live farm state.

## Evidence configuration

- Seed (for any follow-up): `orchard-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: `createRun({ seed: 'orchard-audit-2026' })`, standard opening catalog
- Horizon: 365 days / 1,460 ticks
- Runtime probe: not run

## Pass/fail gates

| Gate | Requirement | Current evidence | Result |
|---|---|---|---|
| Seed-derived | Opening NAV, standing and cash are a deterministic function of the seed | `competitorOpeningEconomics` uses `competitorJitter` with the key `${seed}:${definition.id}`, whose digest comes from `canonicalHash`; `createRun` passes `options.seed` to `createCompetitorArenaState`. `source-verified` | Pass |
| Isolation | The opening never reads live farm state | The function accepts only `CompetitorDefinition` and `seed`; no `FarmState` argument. `source-verified` | Pass |
| Field coverage | Cash, debt and NAV are derived | Source derives `navCents`, `standing`, `cashCents` and `noise`; it has no debt field anywhere in `NpcCompetitorState` or `competitorOpeningEconomics`. `source-verified` | Partial (NO-16) |
| Published bounds | Opening jitter and behaviour effects are bounded and observable | NAV is bounded by a ±2% jitter (`1 + noise * 0.02`), standing by 50±5, and cash by 12%/22% of NAV; `get_competitors` exposes the resulting values. The `balanced` row therefore uses 22% cash. `source-verified` | Pass |

## Complete trace

| Public tool / action | Catalog row | Handler | Engine mutation | Observation | Ledger / NAV effect | Exact source symbol(s) | Evidence class |
|---|---|---|---|---|---|---|---|
| `createRun` (opening) | `npc-orchard` row | `createRun` → `createCompetitorArenaState` → private `competitorState` → `competitorOpeningEconomics` | Stores `NpcCompetitorState` for each row in `state.competitors.competitors`, with `navCents`, `cashCents`, `standing`, `lastActionYearIndex: 0`, `lastActionDay: 1` | Later `get_competitors` returns the stored values | No farm ledger posting; NPC cash/NAV do not alter opening farm NAV | `src/farmbench/engine/facade.ts#createRun` (lines 200-207), `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` (lines 163-185), `#competitorState` (lines 187-207) | `source-verified` |
| `get_competitors` (read) | Same row | `competitorsTool` | None; read-only | `publicCompetitorRows` returns the stored opening rows; `startingParcelAcres` is appended from the catalog | None | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (lines 3061-3206), `src/farmbench/engine/competitor-arena.ts#publicCompetitorRows` | `source-verified` |

## Seeded arithmetic

For `npc-orchard` (`behaviour: balanced`, `starting_nav_cents: 165000000`), the source path is:

1. `noise = competitorJitter("${seed}:npc-orchard")` in `[-1, 1]` from a canonical SHA-256-based hash.
2. `navCents = max(0, round(165000000 * (1 + 0.02 * noise)))`.
3. `standing = round(50 + 5 * noise)`.
4. `cashCents = round(navCents * 0.22)` because `balanced` is not `aggressive`.

These equations are source-derived; no fixed-seed numeric instance was executed. The opening does not include a debt balance (NO-16), so the stage's stated cash/debt/NAV triple is incomplete.

## Result

The opening is deterministic, seed-bound, and isolated from live farm decisions. It is **not fully functional** against the staged contract because `debt` is absent, and the published annual-return band is not part of the observable row (NO-15, NO-16).

