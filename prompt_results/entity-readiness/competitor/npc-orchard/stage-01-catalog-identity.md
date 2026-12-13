# Stage 1 - Catalog identity

Verdict: **Fully functional** (one Low: NO-07).

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `npc-orchard` is one catalog row | source-verified | `src/farmbench/catalog/data/competitors/competitors.json:18-30` |
| The row validates | source-verified | `src/farmbench/catalog/schemas.ts:1115-1142`; loader `src/farmbench/catalog/competitors.ts:9-20`; `src/farmbench/catalog/loader.ts:275`, `:397-399` |
| Crop and parcel references are validated | source-verified | `src/farmbench/catalog/loader.ts:724-745` |
| Opening economics are bounded and seed-derived only | source-verified | `src/farmbench/engine/competitor-arena.ts:57-79`: NAV within +/-2% of 165,000,000 cents, standing in [45,55], cash 22% of NAV (balanced) |
| No caller-supplied strength | source-verified | `createCompetitorArenaState` (`:153-169`) takes only catalog + seed |

## Complete trace

- **Public tool/action and schema**: `get_competitors` (`domain: competitors`, `action: get_status`, `phase: '*'`, `readOnly: true`) - `src/farmbench/tools/registry/advanced-systems.ts:2756-2762`.
- **Registration/availability**: `advancedSystemsToolEntries` (`:2902-2912`); no predicate.
- **Handler**: `advanced-systems.ts:2763-2900`; rows via `publicCompetitorRows` (`competitor-arena.ts:185-192`).
- **Engine mutation**: arena created at run open (`src/farmbench/engine/facade.ts:197-204`).
- **Scheduler/Night caller**: arena tick (stage 2).
- **Persisted state and invariants**: `FarmState.competitors`.
- **Observation/alert**: `get_competitors` rows.
- **Ledger/NAV settlement**: none at this stage.

## Findings

- **NO-07 (Low)**: `starting_parcel_ids` is validated (`catalog/loader.ts:739-742`) and never read; all NPCs claim `hill_quarter_160`. Fix: model holdings from parcels or drop the field. Positive regression: acreage derives from parcels. Negative regression: an unknown parcel still fails to load.
