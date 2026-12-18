# Stage 1 — Catalog identity

**Question:** does the `npc-prairie` row load with its aggressive acreage,
contractor share and published bands, and can no caller alter it?

**Verdict: Fully functional** (source-verified; no runtime probe).

**Audit record:** seed `npc-prairie-audit-2026`, ruleset `realism_v1`, canonical
`standard` opening, 365-day / 1,460-tick horizon. This stage is seed-independent.

## Evidence matrix

| Gate | Catalog row / input | Arena handler | Engine mutation | Observation | Ledger / NAV effect | Exact symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|
| Exposed — exactly one row, one registration, no shadow entity | `npc-prairie` appears once in `competitors.json` (lines 31–43); a repo-wide search finds one `src` occurrence | `createCompetitorArenaState` maps every definition to exactly one `NpcCompetitorState` | `state.competitors.competitors` gains one row per definition | `get_competitors`, `get_shared_market`, `get_elevator_slots` read the same arena | none | `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState`; `src/farmbench/catalog/competitors.ts#parseCompetitorCatalog` | committed-artifact + source-verified | Pass |
| Reachable — the catalog is loaded and cross-checked at run open | bundle slot `competitors` from `loadCompetitorCatalog()` | arena is seeded in `createRun` whenever `catalog.competitors !== undefined` | `state.competitors = createCompetitorArenaState(catalog.competitors, options.seed)` | every run carries the arena | none | `src/farmbench/catalog/loader.ts#loadCatalogBundle`; `src/farmbench/engine/facade.ts#createRun` (lines 197–205) | source-verified | Pass |
| Executed — the row is materialised with catalog values | acres 1,120, crew 5, machines 9, 55%, aggressive | `competitorState` copies acres/crops/crew/machines/contractor pct; `behaviour` is read from the definition on each tick | persisted `NpcCompetitorState` | `get_competitors` publishes the row via `publicCompetitorRows` | none at identity time | `src/farmbench/engine/competitor-arena.ts#competitorState` | source-verified | Pass |
| Effective — no caller may alter the row | catalog JSON is immutable input | loader deep-freezes the bundle | no agent tool writes competitor definitions; only `withFarmSlotReservation` writes the farm side of a slot | `publicCompetitorRows` returns deep-enough copies (crop list copied) | none | `src/farmbench/catalog/loader.ts#loadCatalogBundle`; `src/farmbench/engine/competitor-arena.ts#publicCompetitorRows` | source-verified | Pass |
| Observable — the row and its bands are disclosed | row fields | summary | none | tool publishes id, name, acres, crops, crew, machines, contractor %, standing, NAV, cash | none | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool`; `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | source-verified | Pass (caveat) |
| Settled — catalog identity is durable | one JSON file | arena persisted inside `FarmState`, hashed canonically | snapshots carry it | replay restores it | none | `src/farmbench/engine/state/advanced-systems-state.ts#CompetitorArenaState` | source-verified | Pass |
| Repeatable — catalog hash pins identity | bundle hash includes the table | deterministic map order | deterministic | same catalog → same rows | none | `src/farmbench/catalog/loader.ts#hashCatalogBundle` | source-verified | Pass |

## Full trace

1. **Catalog.** `loadCompetitorCatalog()` (`src/farmbench/catalog/competitors.ts`)
   reads `data/competitors/competitors.json` and `parseCompetitorCatalog` validates
   `CompetitorCatalogSchema` (`src/farmbench/catalog/schemas.ts`, lines 1119–1149):
   one array, `minItems: 1`, `additionalProperties: false`, `behaviour` in
   `conservative|balanced|aggressive`, contractor share 0–100. The parser also
   rejects duplicate ids, so there is no shadow `npc-prairie`.
2. **Bundle assembly.** `loadCatalogBundle` runs `loadCompetitorCatalog` inside one
   `Promise.all`; `buildCatalogBundle` calls
   `assertCompetitorReferences` (`src/farmbench/catalog/loader.ts`, lines 754–779),
   which resolves `corn`/`soybean` against the crop catalog and
   `hill_quarter_160` against the parcel catalog. A bad reference fails the run
   before opening state exists.
3. **Run open.** `createRun` (`src/farmbench/engine/facade.ts`, lines 146–228)
   builds the starting state, applies run config, then seeds
   `competitors: createCompetitorArenaState(catalog.competitors, options.seed)`
   (lines 197–205) *unconditionally* when the catalog has the table. It then runs
   `assertStateInvariants`, `assertNoCatalogReferences` and
   `assertDomainCapabilities` before returning.
4. **Arena row.** `createCompetitorArenaState` (`competitor-arena.ts`, lines
   153–169) maps all four definitions through `competitorState` (lines 81–101),
   copying acres, crops, crew, machines, contractor share and opening standing /
   NAV / cash. `behaviour` is **not** persisted on the row; the tick re-reads it
   from the catalog definition by id.
5. **Observation.** `get_competitors` (`src/farmbench/tools/registry/advanced-systems.ts`,
   lines 2937–3072) spreads `competitorArenaSummary(state.competitors)` and
   `publicCompetitorRows(state.competitors)`. `get_shared_market` and
   `get_elevator_slots` (`foundation.ts`, lines 915–1034) read the same arena.
6. **Mutation / NAV.** No ledger entry and no farm-NAV effect comes from catalog
   identity. The row's only identity-level consequence is the later arena tick
   and the later NAV adjustment (stages 3–4).
7. **Immutability.** The loader freezes the bundle; `publicCompetitorRows` copies
   each row and its crop list. No registered tool writes
   `state.competitors.competitors[*]`; the only arena writer besides the tick is
   `withFarmSlotReservation` (`logistics.ts`, lines 300–321), which touches
   `elevatorSlots[*].farmBookedUnits`.

## Caveats recorded in this stage

- The agent-facing tool does **not** publish the `behaviour` class or the daily
  return band (`DAILY_RETURN_BPS`); only acres, crew, machines, contractor
  share, standing, NAV, cash and crops reach it. "Published bands" is therefore
  only true for the catalog-registered NAV/acre and contractor-share bands,
  which live in validity evidence rather than in the tool output.
- `CreateRunOptions.competitors?: boolean` (`facade.ts`, line 102) is never
  read; the arena is always seeded when the catalog has competitors (NP-15).

## Limits

No dispatcher or engine call was executed. The verdict rests on reading the
schema, loader, facade and arena source; a runtime failure in
`loadCompetitorCatalog` or `createRun` would not be visible here.
