# Stage 1 — Catalog identity

Does `npc-hansen` load once from the competitor catalog, and does
`competitorOpeningEconomics` produce bounded, non-leaking economics with no
caller-supplied strength?

**Result: Pass (source-verified).** No runtime probe.

## Evidence matrix

| Requirement | Public surface / predicate | Handler & engine mutation | Persisted state / invariants | Observation / alert | Ledger & NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| Single catalog row | none (load-time) | `loadCompetitorCatalog` → `parseCompetitorCatalog` validates with `CompetitorCatalogSchema`; duplicate ids rejected | `CatalogBundle.competitors` set by `loadCatalogBundle` | surfaces via `get_competitors`, `get_shared_market` | no ledger | `src/farmbench/catalog/competitors.ts#loadCompetitorCatalog`, `#parseCompetitorCatalog`, `src/farmbench/catalog/loader.ts#loadCatalogBundle` | `source-verified` |
| `npc-hansen` definition | none | reads `competitors.json` row 0 | id `npc-hansen`, name `Hansen Family Farm`, 640 ac, 420,000,000c starting NAV, crops corn/soybean/winter_wheat, crew 3, machines 6, contractor 35%, behaviour `conservative` | tool rows | none | `src/farmbench/catalog/data/competitors/competitors.json` | `source-verified` |
| Strict catalog shape | none | `CompetitorDefinitionSchema` has `additionalProperties: false`; `contractor_capacity_pct` bounded 0–100; `acres` > 0; `starting_nav_cents` integer ≥ 0; `labour_crew`/`machine_count` integers ≥ 0; enum behaviour | — | — | — | `src/farmbench/catalog/schemas.ts#CompetitorDefinitionSchema`, `#CompetitorCatalogSchema` | `source-verified` |
| Crop/parcel references resolve | none | `assertCompetitorReferences` cross-checks `crop_ids` and `starting_parcel_ids` against loaded catalogs | throws on unknown reference | — | — | `src/farmbench/catalog/loader.ts#assertCompetitorReferences` | `source-verified` |
| Opening economics bounded | no tool input | `competitorOpeningEconomics(definition, seed)`: NAV ±2%, standing 50±5, cash 12%/22% by behaviour; noise from `competitorJitter(seed:id)` ∈ [−1,1] | `NpcCompetitorState` persisted by `createCompetitorArenaState` | `get_competitors` row | no ledger | `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics`, `#competitorJitter` | `source-verified` |
| No caller-supplied strength | `get_competitors` takes no arguments; `get_shared_market` accepts only `service`; `get_elevator_slots` accepts only `day` | handlers read only `state.competitors` / catalog; no handler writes competitor strength | — | — | — | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool`, `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | `source-verified` |
| Public rows are non-leaking copies | `get_competitors` returns `publicCompetitorRows` | `publicCompetitorRows` copies each row and `cropIds` | mutating a returned row cannot change persisted state | — | — | `src/farmbench/engine/competitor-arena.ts#publicCompetitorRows` | `source-verified` |

## Derivation for `npc-hansen`

- `noise = competitorJitter("<seed>:npc-hansen") ∈ [-1, 1]` (canonical hash).
- `navCents = round(420_000_000 × (1 + 0.02 × noise))` → **411,600,000–428,400,000 c**.
- `standing = round(50 + 5 × noise)` → **45–55**.
- `cashCents = round(navCents × 0.22)` (behaviour `conservative`) → **90,552,000–94,248,000 c**.
- `contractorCapacityPct = 35` → `competitorBookedUnits = round(5000 × 0.35) = 1,750` bu/day.

All four derive from the catalog row plus the run seed only. Agent tool calls
cannot supply a strength, standing, NAV or capacity number. The
`starting_parcel_ids` entry is catalog metadata resolved into
`startingParcelIds`/`startingParcelAcres` in the `get_competitors` readout (the
`hill_quarter_160` parcel, 160 ac); it does not create a competitor land
holding in farm state (documented in `lat.md/tool-catalog.md`).

## Gates

- Exposed: yes — one catalog row, schema-validated, duplicate ids rejected.
- Reachable: n/a (load-time).
- Executed: at run open (`createRun` attaches the arena, stage 2).
- Effective: the row is the sole source of opening NAV, cash, standing and
  contract share.
- Observable: via `get_competitors` / `get_shared_market`.
- Settled: NPC NAV is a persisted number with no ledger posting (stage 4).

No finding for this stage.
