# Stage 1 - Catalog identity

Fixed config: seed `audit-npc-orchard-2026`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe was authorized; runtime behaviour is not re-probed.

Question: does the `npc-orchard` row load with its acres, enterprises and published bands, and can any caller forge its opening economics?

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Exactly one `npc-orchard` row in the bundled competitor catalog; `parseCompetitorCatalog` rejects duplicate ids | committed-artifact + source-verified | pass |
| Reachable | `loadCompetitorCatalog` is called unconditionally by `loadCatalogBundle`; `assertCompetitorReferences` resolves `crop_ids` (`pumpkin`, `corn_early`) and `starting_parcel_ids` (`hill_quarter_160`) | source-verified | pass |
| Executed | `createRun` calls `createCompetitorArenaState(catalog.competitors, seed)`, which maps every definition through `competitorState` | source-verified | pass |
| Effective | Opening economics are a pure function of catalog row + seed; no tool or caller can set competitor NAV/cash/standing | source-verified | pass |
| Observable | `get_competitors` returns `publicCompetitorRows` (copied rows, copied `cropIds`); `get_shared_market` returns the same summary | source-verified | pass |
| Settled | Catalog bundle is deep-frozen; arena rows are copies of primitives | source-verified | pass |

## Full trace

| Step | Public surface | Catalog row | Handler / symbol | Engine mutation | Observation | Ledger / NAV effect | Evidence class |
|---|---|---|---|---|---|---|---|
| Load | (no tool) | `competitors.json` row `npc-orchard` | `src/farmbench/catalog/competitors.ts#loadCompetitorCatalog` -> `parseCompetitorCatalog` | none | `LoadedCatalogBundle.competitors` | none | source-verified |
| Cross-ref | (no tool) | `crop_ids`, `starting_parcel_ids` | `src/farmbench/catalog/loader.ts#assertCompetitorReferences` | none; throws on unknown crop/parcel | bundle hash | none | source-verified |
| Run open | `createRun` | all four rows | `src/farmbench/engine/facade.ts#createRun` (lines 197-205) -> `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState` | writes `state.competitors` (`competitors[]`, `elevatorSlots[]`, `lastUpdate`) | `get_competitors`, `get_shared_market`, `get_elevator_slots` | none at this step | source-verified |
| Row projection | `get_competitors` | `npc-orchard` | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` -> `src/farmbench/engine/competitor-arena.ts#publicCompetitorRows` | none (read-only) | `{ id, name, acres: 180, cropIds: ['pumpkin','corn_early'], labourCrew: 2, machineCount: 3, contractorCapacityPct: 20, standing, navCents, cashCents }` | none | source-verified |
| Summary | `get_shared_market` / `get_competitors` | all rows | `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` | none | `competitorCount: 4`, `totalAcres: 2000`, `npcLabourCrew: 11`, `npcContractorCapacityPct: 120`, `bookedUnitsByOwner` incl. `npc-orchard: 1000` (16.67%) | none | source-verified |

## Notes

- The row resolves `pumpkin` and `corn_early` against `CROP_IDS` and `hill_quarter_160` against the parcel catalog. `npc-orchard` is one of four rows; no shadow or placeholder registration exists for the competitor in `TOOL_REGISTRY` (the tools are `get_competitors`, `get_shared_market`, `get_elevator_slots`, each registered once).
- `starting_parcel_ids` is validated here but never read by the arena (see NO-15); the row's economics come from `starting_nav_cents`, `contractor_capacity_pct`, `labour_crew`, `machine_count`, `crop_ids` and `behaviour`.
- `publicCompetitorRows` copies each row and its crop list, and the catalog is deep-frozen, so a caller mutating a returned row cannot change the persisted arena (`tests/unit/engine/enh-competitor-arena-authority.test.ts` also asserts this - committed test, not run).
- No caller can forge opening economics: there is no tool that writes `state.competitors.competitors[*].navCents/cashCents/standing`; the only arena writers are the tick (`advanceCompetitorArenaState`) and the farm slot mirror (`withFarmSlotReservation`).

**Verdict: Fully functional.**
