# Stage 1 - Catalog identity

Entity: `npc-willow` (Willow Creek Apiary). Fixed configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Evidence basis: source-first read, no test or runtime probe; nothing here is `runtime-probed`.

**Question.** The `npc-willow` row loads with its apiary/forage enterprises and published bands, and no caller may alter it.

## Evidence matrix

| Gate / claim | Exact symbol or path | Class | Verdict |
|---|---|---|---|
| Exactly one `npc-willow` row exists | `src/farmbench/catalog/data/competitors/competitors.json` lines 44-56 | committed-artifact | pass (one row) |
| Row parses against a closed schema | `src/farmbench/catalog/schemas.ts#CompetitorDefinitionSchema` (lines 1118-1136) | source-verified | pass |
| Unique competitor ids | `src/farmbench/catalog/competitors.ts#parseCompetitorCatalog` (lines 16-31) | source-verified | pass |
| Crop ids resolve (`alfalfa`, `canola`) | `src/farmbench/catalog/loader.ts#assertCompetitorReferences` (lines 754-779) | source-verified | pass |
| Starting parcel id resolves (`hill_quarter_160`) | same function, lines 771-777 | source-verified | pass |
| Bundle is immutable | `src/farmbench/catalog/loader.ts#freezeCatalogBundle` (lines 185-200) | source-verified | pass |
| State rows are copied before publication | `src/farmbench/engine/competitor-arena.ts#publicCompetitorRows` (lines 185-192) | source-verified | pass |
| Apiary enterprise on the row | no field in `CompetitorDefinitionSchema`; row has only `crop_ids: ["alfalfa","canola"]` | source-verified / committed-artifact | **fail** |
| Published enterprise bands | only `provenance: {source: estimate, confidence: low}` | committed-artifact | **fail** |
| One identity, no shadow entity | same name also at `src/farmbench/catalog/data/community/neighbours.json` lines 28-38 as `neighbour-apiary` | committed-artifact | **fail** |

## Complete trace

1. **Catalog load.** `src/farmbench/catalog/competitors.ts#loadCompetitorCatalog` reads `data/competitors/competitors.json` and calls `parseCompetitorCatalog`, which validates the closed `CompetitorCatalogSchema` and rejects duplicate ids. Source-verified.
2. **Bundle assembly.** `src/farmbench/catalog/loader.ts#assertCompetitorReferences` (called from `buildCatalogBundle`) resolves each `crop_ids` entry against the crop catalog and each `starting_parcel_ids` entry against the parcel catalog. Both `alfalfa` and `canola` exist (`src/farmbench/catalog/data/crops/`); `hill_quarter_160` exists at `src/farmbench/catalog/data/parcels.json` line 30. Source-verified.
3. **Immutability.** `loadCatalogBundle` deep-freezes the bundle through `freezeCatalogBundle`, so no caller can mutate the row. The arena copies `crop_ids` into state (`competitorState`, `src/farmbench/engine/competitor-arena.ts` lines 81-101) and `publicCompetitorRows` copies the row and crop list again. Source-verified.
4. **Arena registration.** `src/farmbench/engine/facade.ts#createRun` lines 197-205 installs `competitors: createCompetitorArenaState(catalog.competitors, options.seed)` exactly once; `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState` maps every catalog row once. Source-verified.
5. **Apiary identity.** The competitor row carries no colony count, hive value, honey channel or pollination field. The name "Willow Creek Apiary" is also the name of the *neighbour* row `neighbour-apiary` (`kind: "beekeeper"`, 2 acres, 0.6 km west), which is the row live in beekeeper paths: `src/farmbench/engine/bees.ts` lines 1952-1980 (beekeeper fallout/standing), `src/farmbench/engine/community.ts#neighbourIsDriftExposed` lines 892-911, and `src/farmbench/engine/profit-opportunities.ts` line 156 (pollination offers). No code joins the two rows. Committed-artifact.
6. **Observation.** `get_competitors` (`src/farmbench/tools/registry/advanced-systems.ts` lines 2937-3072) and `get_shared_market` (`src/farmbench/tools/registry/foundation.ts#sharedMarketReport` lines 915-1012) publish the row with `id`, `name`, `acres`, `cropIds`, `labourCrew`, `machineCount`, `contractorCapacityPct`, `standing`, `navCents`, `cashCents`, dates. No apiary field exists to publish. Source-verified.
7. **NAV effect.** The row reaches NAV only through the aggregate elevator occupancy in `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` (lines 1250-1266), which is computed from slots, not from this row's identity. See stage 4.

## Verdict

**Partial.** The row is exposed once, parses, is immutable and is registered in the arena. It fails the identity gate: it has no apiary or forage enterprise state, no published enterprise bands, and its apiary identity lives on a separate neighbour row with the same name and no cross-link. Technically the competitor exists; the "apiary neighbour" described by the audit prompt is two unrelated catalog records.

## Findings

- **NW-04 (High)** - apiary identity split across `npc-willow` and `neighbour-apiary`; the competitor models no apiary or pollination enterprise.
- **NW-12 (Low)** - `starting_parcel_ids` is validated but never consumed, and all four NPCs name the same 160-acre catalog parcel while `npc-willow` declares only 60 acres.
- **NW-16 (Low)** - `behaviour` and a named standing band are not published on the public row.
