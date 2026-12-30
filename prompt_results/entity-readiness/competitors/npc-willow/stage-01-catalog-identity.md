# Stage 1 — Catalog identity

## Scope

The `npc-willow` row loads with its enterprises and published bands; no caller may alter it.

## Status

**Functional, with premise defects** — one catalog row, one arena registration, no shadow entity;
but the row is crop-only (no apiary enterprise) and its starting parcel is 160 ac against 60
declared acres.

## Evidence matrix

| Gate | Result | Symbol / evidence | Class |
|---|---|---|---|
| Exactly one catalog row | pass | `src/farmbench/catalog/data/competitors/competitors.json` (`id: "npc-willow"`, lines 44–58) | source-verified |
| Row schema, no extra keys | pass | `CompetitorDefinitionSchema` (`src/farmbench/catalog/schemas.ts:1119`, `additionalProperties: false`) | source-verified |
| Cross-references validated | pass | `assertCompetitorReferences` (`src/farmbench/catalog/loader.ts:850`) checks `crop_ids` (`alfalfa`, `canola`) and `starting_parcel_ids` (`hill_quarter_160`) | source-verified |
| One arena registration | pass | `createCompetitorArenaState` maps every catalog row 1:1 (`competitor-arena.ts:312–328`); no second path builds arena rows | source-verified |
| Values published | pass | `acres 60`, `starting_nav_cents 52_000_000`, `labour_crew 1`, `machine_count 2`, `contractor_capacity_pct 10`, `behaviour conservative` | source-verified |
| Caller cannot mutate persisted arena | pass | `publicCompetitorRows` copies row + `cropIds` (`competitor-arena.ts:344–351`); `get_competitors` returns those copies (`advanced-systems.ts:3119`) | source-verified + committed-artifact (`enh-competitor-arena-authority.test.ts`, "published rows are copies") |
| Apiary enterprise present | **fail** | catalog row has no apiary field/enterprise; only `alfalfa`, `canola`; `CompetitorDefinitionSchema` has no apiary key | source-verified; committed north-star test `competitors-elevator-queue.test.ts` "NW-04" asserts the row is *not* apiary |
| Starting parcel matches declared acres | **fail** | `starting_parcel_ids: ["hill_quarter_160"]` resolves to 160 ac while `acres: 60`; all four rows share the same parcel | source-verified |

## Complete trace

1. `loadCatalogBundle` reads `competitors.json` into `catalog.competitors` (`CompetitorCatalog`).
2. Validation rejects duplicate ids (`src/farmbench/catalog/competitors.ts:23`) and unknown crop /
   parcel references (`loader.ts:850–861`).
3. `createRun` attaches the arena once: `state.competitors = createCompetitorArenaState(catalog.competitors, options.seed)`
   (`src/farmbench/engine/facade.ts:200–207`).
4. `createCompetitorArenaState` maps each definition through `competitorState` → `competitorOpeningEconomics`
   (see stage 2), so `npc-willow` is one `NpcCompetitorState` row with a copied `cropIds` array.
5. Any reader goes through `publicCompetitorRows` (copies) or `competitorArenaSummary` (aggregates).
   No tool writes the catalog fields; only the arena tick writes `navCents`/`cashCents`/timestamps.

### No shadow entity

- Grep for `npc-willow` across `src/` returns exactly one occurrence: the catalog row.
- The similarly named `neighbour-apiary` ("Willow Creek Apiary", `kind: "beekeeper"`,
  `src/farmbench/catalog/data/community/neighbours.json:29–37`) is a **different entity** (community
  neighbour), not the competitor. This is the source of the prompt's apiary premise (F-04).

## Defects

- **F-04** (the row has no apiary enterprise) — detailed in `findings-and-fixes.md`.
- **F-07** (starting parcel acreage conflicts with declared acres; all rows share one parcel).
