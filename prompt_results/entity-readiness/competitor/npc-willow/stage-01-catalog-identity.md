# Stage 1 - Catalog identity

Verdict: **Fully functional** (one Low: NW-07).

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `npc-willow` is one catalog row | source-verified | `src/farmbench/catalog/data/competitors/competitors.json:44-56` |
| The row validates | source-verified | `src/farmbench/catalog/schemas.ts:1115-1142`; `src/farmbench/catalog/competitors.ts:9-20`; `src/farmbench/catalog/loader.ts:275`, `:397-399` |
| Crop/parcel references are validated | source-verified | `src/farmbench/catalog/loader.ts:724-745` |
| Opening economics are bounded and seed-derived | source-verified | `src/farmbench/engine/competitor-arena.ts:57-79`: NAV within +/-2% of 52,000,000 cents, standing [45,55], cash 22% of NAV (conservative) |
| No caller-supplied strength | source-verified | `createCompetitorArenaState` (`:153-169`) |
| The "Apiary" name has no apiary state effect | source-verified | `competitorState` (`:81-101`) copies only catalog fields; no apiary model reads competitors |

## Complete trace

- **Public tool/action and schema**: `get_competitors` (`domain: competitors`, `action: get_status`, `phase: '*'`, `readOnly: true`) - `src/farmbench/tools/registry/advanced-systems.ts:2756-2762`.
- **Registration/availability**: `advancedSystemsToolEntries` (`:2902-2912`); no predicate.
- **Handler**: `advanced-systems.ts:2763-2900`; `publicCompetitorRows` (`competitor-arena.ts:185-192`).
- **Engine mutation**: arena at run open (`src/farmbench/engine/facade.ts:197-204`).
- **Scheduler/Night caller**: arena tick (stage 2).
- **Persisted state and invariants**: `FarmState.competitors`.
- **Observation/alert**: `get_competitors` rows.
- **Ledger/NAV settlement**: none at this stage.

## Findings

- **NW-07 (Low)**: `starting_parcel_ids` validated only (`catalog/loader.ts:739-742`), never used; all NPCs share one parcel. Fix: model holdings or drop. Positive regression: acreage derives from parcels. Negative regression: unknown parcel still fails to load.
