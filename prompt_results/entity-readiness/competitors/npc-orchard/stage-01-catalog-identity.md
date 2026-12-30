# Stage 1 — Catalog identity

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

Scope: the `npc-orchard` row loads with its acres, enterprises and published bands; no caller can forge its opening economics.

## Evidence configuration

- Seed (for any follow-up): `orchard-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: loaded catalog with default real opening state
- Horizon: 365 days / 1,460 ticks
- Runtime probe: not run

## Pass/fail gates

| Gate | Requirement | Current evidence | Result |
|---|---|---|---|
| Exposed | Exactly one catalog row and one arena registration; no shadow or placeholder | One `npc-orchard` entry in `src/farmbench/catalog/data/competitors/competitors.json:19-35`; `parseCompetitorCatalog` validates duplicate ids; `createCompetitorArenaState` maps every catalog row once; `competitorsTool` is a live provider-visible `get_competitors` entry at order 112. `source-verified` | Pass |
| Referential integrity | Acres, crops and starting parcels are valid catalog references | `CompetitorDefinitionSchema` at `src/farmbench/catalog/schemas.ts:1119-1146`; `assertCompetitorReferences` at `src/farmbench/catalog/loader.ts:842-866` resolves crop and parcel ids. `source-verified` | Pass |
| Published identity | The row exposes its acres, enterprises and known bands | `get_competitors` returns state-derived competitor rows plus `startingParcelIds`/`startingParcelAcres`. `NPC_ANNUAL_NAV_RETURN_BAND_BPS` exists at `src/farmbench/engine/competitor-arena.ts:118-121` and is registered provisionally, but the tool does not publish it. `source-verified` | Partial |
| No caller-forged economics | No agent tool can set the row's NAV, cash, acres or capacity | `competitorsTool.invoke` ignores caller input and reads persisted arena state. Run creation accepts a catalog programmatically, not through the public tool surface. `source-verified` | Pass |
| Capacity identity consistency | The published identity is internally coherent | The row says 180 acres and its sole starting parcel is `hill_quarter_160`, whose catalog acreage is 160; all four NPCs also name that same parcel. `source-verified` (NO-14) | Partial |

## Complete trace

| Public tool / action | Catalog row | Handler | Engine mutation | Observation | Ledger / NAV effect | Exact source symbol(s) | Evidence class |
|---|---|---|---|---|---|---|---|
| Run open (`createRun`) | `npc-orchard`; 180 acres; pumpkin, corn_early; 2 crew; 3 machines; 20% contractor share; balanced; starting NAV 165,000,000c | `createRun` | Attaches `createCompetitorArenaState(catalog.competitors, seed)` to `FarmState.competitors` | Not an agent call; state is later visible through `get_competitors` | No ledger posting; NPC NAV/cash are comparative state fields, not farm equity | `src/farmbench/engine/facade.ts#createRun` (lines 200-207), `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState` | `source-verified` |
| Tool discovery and call (`get_competitors`) | Same row | `competitorsTool` / registered name `get_competitors` | Read-only: returns the same state | Rows contain id, name, acres, cropIds, crew, machines, contractor share, standing, NAV, cash, plus resolved starting parcel ids/acres | None | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (lines 3061-3206), `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | `source-verified` |
| Catalog validation | Same row | `loadCatalogBundle` → `parseCompetitorCatalog` → `assertCompetitorReferences` | None | Would throw at load on duplicate id or unresolved crop/parcel | None | `src/farmbench/catalog/competitors.ts#parseCompetitorCatalog`, `src/farmbench/catalog/loader.ts#assertCompetitorReferences` | `source-verified` |

## Detailed identity

Source-verified values from `competitors.json`:

- `id`: `npc-orchard`
- `name`: `Orchard Ridge`
- `acres`: `180`
- `starting_nav_cents`: `165000000`
- `starting_parcel_ids`: `["hill_quarter_160"]`
- `crop_ids`: `["pumpkin", "corn_early"]`
- `labour_crew`: `2`
- `machine_count`: `3`
- `contractor_capacity_pct`: `20`
- `behaviour`: `balanced`
- `provenance`: `estimate` / `low`

The row also has one arena registration via `createCompetitorArenaState`, not a duplicate roster write. The global annual-return band (`-5000` to `35000` bps/year) is defined and registered but absent from the `get_competitors` payload (NO-15).

## Result

The row is exposed and cannot be forged by a tool caller. Stage 1 is **partially functional** because the public identity omits the claimed published band and publishes a 180-acre row alongside a 160-acre starting-parcel readout (NO-14, NO-15).

