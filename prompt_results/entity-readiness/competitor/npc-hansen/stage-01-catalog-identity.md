# Stage 1 - Catalog identity

Verdict: **Fully functional** (one Low: NH-07).

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `npc-hansen` is one catalog row | source-verified | `src/farmbench/catalog/data/competitors/competitors.json:5-17` |
| The row validates against the schema | source-verified | `src/farmbench/catalog/schemas.ts:1115-1142` (`CompetitorDefinitionSchema`), loader `src/farmbench/catalog/competitors.ts:9-20`, integrated at `src/farmbench/catalog/loader.ts:275`, `:397-399` |
| Crop and parcel references are validated | source-verified | `src/farmbench/catalog/loader.ts:724-745` (`assertCompetitorReferences`) |
| Opening economics are bounded and do not leak farm state | source-verified | `src/farmbench/engine/competitor-arena.ts:57-79`: noise from `seed:definition.id` only, NAV within +/-2%, standing in [45,55], cash 12% (aggressive) or 22% of NAV |
| No caller-supplied strength is accepted at arena creation | source-verified | `createCompetitorArenaState` (`:153-169`) takes only the catalog and a non-empty seed |
| The farm seed is never read by the NPC | source-verified | `competitorJitter` hashes its own key (`:51-54`); `advanceCompetitorArenaState` reads only the completed clock and catalog (`:266-334`) |

## Complete trace

- **Public tool/action and schema**: identity surfaces through `get_competitors` (`domain: competitors`, `action: get_status`, `phase: '*'`, `readOnly: true`) - `src/farmbench/tools/registry/advanced-systems.ts:2756-2762`.
- **Registration/availability**: `advancedSystemsToolEntries` includes `competitorsTool` (`advanced-systems.ts:2902-2912`); no prerequisite predicate.
- **Handler**: `advanced-systems.ts:2763-2900`; rows via `publicCompetitorRows` (`src/farmbench/engine/competitor-arena.ts:185-192`).
- **Engine mutation**: arena created at run open (`src/farmbench/engine/facade.ts:197-204`).
- **Scheduler/Night caller**: the arena system (stage 2).
- **Persisted state and invariants**: `FarmState.competitors` (`CompetitorArenaState`), validated by the state invariants for advanced systems.
- **Observation/alert**: `get_competitors` data rows.
- **Ledger/NAV settlement**: none at identity stage.

## Findings

- **NH-07 (Low)**: `starting_parcel_ids` is only validated (`catalog/loader.ts:739-742`) and never read by the engine; every NPC names `hill_quarter_160`. Fix: either model NPC land holdings from those parcels or drop the field. Positive regression: an NPC's acreage derives from its parcels. Negative regression: a catalog with an unknown parcel still fails to load.
