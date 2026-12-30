# Stage 1 — Catalog identity

Audit date: 2026-12-28. Seed: `npc-prairie-audit-2026-12-28`. Ruleset: `realism_v1`.
Opening: `standard`. Horizon: 365 days (1,460 ticks).

## Scope

The `npc-prairie` row loads with its aggressive acreage, contractor share and
published bands; no caller may alter it.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Exposed | Exactly one catalog row for `npc-prairie` | `src/farmbench/catalog/data/competitors/competitors.json:31-45` | source-verified | pass |
| Exposed | Row is schema-validated and bounded | `CompetitorDefinitionSchema` `src/farmbench/catalog/schemas.ts:1118`; `CompetitorCatalogSchema` `:1138` | source-verified | pass |
| Exposed | Loaded catalog cannot be mutated by a caller | `freezeCatalogBundle` `src/farmbench/catalog/loader.ts:201` | source-verified | pass |
| Exposed | Exactly one arena registration, no shadow entity | `createCompetitorArenaState` `src/farmbench/engine/competitor-arena.ts:312`; catalog JSON is the only `npc-prairie` occurrence in `src/` | source-verified | pass |
| Executed | Row is published through the live tool | `get_competitors` (`competitorsTool`) `src/farmbench/tools/registry/advanced-systems.ts:3064`; registered via `advancedSystemsToolEntries` `:3211`; documented `lat.md/tool-catalog.md:88` | source-verified | pass |
| Observable | Rows are copied before publication | `publicCompetitorRows` `src/farmbench/engine/competitor-arena.ts:344` | source-verified | pass |
| Observable | Aggregate (acres, crew, contractor share) is derived from the arena | `competitorArenaSummary` `src/farmbench/engine/competitor-arena.ts:359`, spread into `get_competitors` `src/farmbench/tools/registry/advanced-systems.ts:3165` | source-verified | pass |
| Observable | Published NAV-return band is disclosed to the agent | `NPC_ANNUAL_NAV_RETURN_BAND_BPS` `src/farmbench/engine/competitor-arena.ts:118`; provisional entry `competitor-npc-annual-nav-return-bps` `src/farmbench/catalog/provisional.ts:586` | source-verified | **fail** (defined, never surfaced by any tool) |

## Complete trace

1. **Catalog row.** `src/farmbench/catalog/data/competitors/competitors.json`
   lines 31-45:

   | Field | Value |
   |---|---|
   | `id` | `npc-prairie` |
   | `name` | `Prairie Grain Partners` |
   | `acres` | `1120` |
   | `starting_nav_cents` | `780000000` (USD 7.8M; 696,429 cents/acre) |
   | `starting_parcel_ids` | `["hill_quarter_160"]` |
   | `crop_ids` | `["corn", "soybean"]` |
   | `labour_crew` | `5` |
   | `machine_count` | `9` |
   | `contractor_capacity_pct` | `55` |
   | `behaviour` | `aggressive` |
   | `provenance` | `{ source: "estimate", confidence: "low" }` |

2. **Validation.** `CompetitorDefinitionSchema`
   (`src/farmbench/catalog/schemas.ts:1118-1136`) enforces `acres > 0`,
   `contractor_capacity_pct` in `[0, 100]`, `behaviour` in
   `{conservative, balanced, aggressive}`, and `additionalProperties: false`.
   `CompetitorCatalogSchema` (`:1138-1146`) requires `minItems: 1` and a shared
   `shared_market_id` (`central-iowa-shared-arena`).

3. **Immutability.** `loadCatalogBundle` deep-freezes the whole bundle via
   `freezeCatalogBundle` (`src/farmbench/catalog/loader.ts:201-215`), so no
   caller can alter the loaded row. Published rows are additionally copied by
   `publicCompetitorRows` (`competitor-arena.ts:344-351`).

4. **Arena registration.** `createCompetitorArenaState`
   (`competitor-arena.ts:312-328`) maps every catalog definition to one
   `NpcCompetitorState`. A repo-wide search for `npc-prairie` in `src/` finds
   only the catalog JSON entry — there is no second implementation or shadow
   entity.

5. **Observation path.** `get_competitors` (`advanced-systems.ts:3060-3214`)
   returns `competitorArenaSummary(state.competitors)`, the copied competitor
   rows (with `startingParcelIds`/`startingParcelAcres` resolved from the parcel
   catalog), `sharedCapacity`, `sharedMarketClearing`, `relativeNavRows` and
   `contractorCapacity`. Nothing in the row path accepts caller-supplied acreage
   or contractor share.

6. **Ledger / NAV effect.** None at this stage. The catalog row is immutable
   input; the NAV effect appears through occupancy (stage 4) and scoring
   (stage 5).

7. **Gap.** The annual NAV-return band exists as
   `NPC_ANNUAL_NAV_RETURN_BAND_BPS` (`competitor-arena.ts:118-121`, min -5,000
   / max 35,000 bps) and as the provisional register entry
   `competitor-npc-annual-nav-return-bps` (`catalog/provisional.ts:586-593`),
   and `NPC_MARKET_RETURN_BAND_BPS = 50` (`:110`). No live tool reads either
   constant, and `LoadedCatalogBundle.provisionalRegister`
   (`catalog/loader.ts:399`) has no tool consumer in `src/`. See FP-01.

## Status

- Evidence classes: `source-verified` (implementation), `committed-artifact`
  (`tests/unit/entity-readiness/competitors-elevator-queue.test.ts`,
  `tests/unit/tools/registry-inventory.test.ts:152`,
  `tests/unit/tools/tool-name-surface.test.ts:141`).
- Runtime probe: not performed.
- Outcome: **partially functional** — everything in the "Exposed" gate passes;
  the "published bands" leg of the observation gate does not.
