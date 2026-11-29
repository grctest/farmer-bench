# Stage 1: Catalog identity — npc-hansen

Verify that `npc-hansen` / Hansen Family Farm — 640 acres, `contractor_capacity_pct: 35`, `labour_crew: 3`, `machine_count: 6`, crops corn/soybean/winter_wheat, behaviour `conservative`, NAV 420,000,000c. It is the **first** row of `catalog/data/competitors/competitors.json` (`competitors.json:5-17`). loads exactly once and that no caller can forge its opening economics.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

The catalog is validated at load; `engine/facade.ts#createRun:164-172` maps every definition into `state.competitors` via `createCompetitorArenaState`. `competitorState:75-95` copies catalog fields into NpcCompetitorState. `publicCompetitorRows:232-237` returns a shallow copy to `get_competitors` (`advanced-systems.ts:2039`) and `get_shared_market` (`foundation.ts:727`). No tool argument reaches the definition: `competitorsTool.invoke` ignores `_args` (`advanced-systems.ts:2013`).

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `catalog/data/competitors/competitors.json`, `TOOL_REGISTRY` via `advancedSystemsToolEntries:2084` | One row per id; `get_competitors` is provider-visible, readOnly, phase `*` | source-verified |
| Reachable | `facade.ts#createRun:164-172` | Arena created at run open whenever the catalog defines competitors | source-verified |
| Executed | `competitorState:75-95` | Catalog fields copied into live state; no placeholder | source-verified |
| Effective | `advanced-systems.ts#competitorsTool:2013` | `_args` ignored; no caller-supplied strength accepted | source-verified |
| Observable | `publicCompetitorRows:233-236` | Rows and summary published by two read tools | source-verified |
| Settled | `invariants-extra.ts#assertScheduledItems`, `facade.ts:185` | Invariant scan runs after arena install | source-verified |
| Repeatable | `catalog.hash` in `facade.ts:190` | Catalog hash pins the row | source-verified |

## Stage verdict

**Fully functional.** Catalog identity and non-forgeable opening inputs are present.
