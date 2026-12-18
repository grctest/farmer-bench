# Stage 1 - Catalog identity of `npc-hansen`

**Fixed context (recorded, not probed):** seed `1`; ruleset `realism_v1` (the sole ruleset); opening scenario `standard` (`CANONICAL_OPENING_ID`), standard difficulty, full observability, individual livestock detail, 1 m zones/grid; horizon 365 days / 1 crop year / 1,460 ticks. No runtime probe was authorized or performed; no tests or check chain were run.

**Evidence classes:** *source-verified* = read directly in current source; *committed-artifact* = catalog JSON, committed reference baseline or committed test; *runtime-probed* = would require running the engine (none performed); *historical* = prior report/prompt note, not current proof.

## Verdict: fully functional (with Low catalog drift)

`npc-hansen` is one schema-validated row of the competitor catalog, loaded once per catalog bundle, and turned into arena state only by `createRun`. Its opening economics are a pure function of the catalog row and the run seed: NAV is bounded to +/-2% of `starting_nav_cents`, standing to 50+/-5 and cash to 22% (non-aggressive) or 12% (aggressive) of NAV. No caller can pass a NAV, standing or strength into the engine arena path. The bound is relative: `starting_nav_cents` itself has no schema maximum (only an integer >= 0), so the absolute size of the arena is a catalog choice rather than an engine bound. Two catalog fields are validated but never consumed (`starting_parcel_ids`, `provenance`), and all four competitors name the same 160-acre parcel while declaring 2,000 acres between them (NH-17). The header comment that competitors "never read the farm seed" is contradicted by `competitorJitter(\`${seed}:${definition.id}\`)` (NH-20).

## Intent read from the design docs

- `lat.md/catalog-loaders.md` ("Community and competitors"): `parseCompetitorCatalog` enforces unique ids; bundle assembly resolves each competitor's `crop_ids` and `starting_parcel_ids`; the table is optional, so consumers must handle `undefined`.
- `lat.md/events-markets.md` ("Supply shocks and competitors"): `competitorOpeningEconomics` writes opening NAV with +/-2% jitter, standing 50+/-5, and cash of 12%/22% of NAV; `competitorJitter` derives the jitter from a canonical hash so the same seed yields the same rival in every lane.
- `lat.md/tool-catalog.md` ("Provider schema surface"): the provider-facing surface for a read-only tool is the registry schema, not a second authority.

## Evidence matrix

| Gate | Claim | Verdict | Evidence class | Exact symbol |
|---|---|---|---|---|
| Exposed | Exactly one catalog row `npc-hansen`, one loader, one schema | verified | source-verified + committed-artifact | `src/farmbench/catalog/data/competitors/competitors.json`; `src/farmbench/catalog/competitors.ts#loadCompetitorCatalog`; `src/farmbench/catalog/schemas.ts#CompetitorDefinitionSchema` |
| Exposed | Public view is `get_competitors` (plus `get_shared_market`, `get_elevator_slots`) | verified | source-verified | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` |
| Reachable | Catalog is part of `CatalogBundle`; no tool gate at this stage | verified | source-verified | `src/farmbench/catalog/loader.ts#buildCatalogBundle`; `src/farmbench/catalog/loader.ts#assertCompetitorReferences` |
| Executed | `createRun` installs the arena from the validated catalog | verified | source-verified | `src/farmbench/engine/facade.ts#createRun` (lines 197-205) |
| Effective | Opening economics are catalog+seed derived and bounded | verified | source-verified | `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` |
| Effective | No caller-supplied strength on the engine path | verified | source-verified | `#createCompetitorArenaState`, `#advanceCompetitorArenaState` |
| Observable | Rows are copied for callers | verified | source-verified | `#publicCompetitorRows` |
| Settled | No ledger posting at opening; score-time adjustment only (stage 4) | verified | source-verified | `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` |
| Repeatable | Deterministic for a fixed seed; no RNG state | verified | source-verified | `#competitorJitter`, `src/farmbench/core/canonical.ts#canonicalHash` |
| Catalog coherence | `starting_parcel_ids` / `provenance` have a runtime consumer | **not verified - no consumer** | source-verified | only `loader.ts#assertCompetitorReferences` validates the parcel ids |
| Catalog coherence | The four NPCs start on distinct, acreage-consistent parcels | **no** | committed-artifact | all four rows name `hill_quarter_160` (160 ac) while declaring 2,000 ac |

## Complete trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Public tool / action and exact schema | `get_competitors` (`action: get_status`, read-only); no hand-written `inputSchema`, so the provider surface is the closed empty object from `toolViewFor`/`exportToolSchemas` (`{type:'object', additionalProperties:false}`). The catalog itself is not a tool. | source-verified |
| Registration and availability predicate | One entry in `advancedSystemsToolEntries` (`competitorsTool`, order 112); spread into `TOOL_REGISTRY` by `src/farmbench/tools/registry.ts` (line 207) minus `get_delegation_status`. No `available` predicate, no `prerequisite`, phase `'*'`; not a placeholder, so `providerVisibleTools`/`availableToolsForState` admit it in every phase. | source-verified |
| Handler | `competitorsTool.invoke` -> `publicCompetitorRows(state.competitors)`, `competitorArenaSummary`, `shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`. | source-verified |
| Engine mutation | Opening: `createRun` -> `createCompetitorArenaState` -> `competitorState` -> `competitorOpeningEconomics`. No mutation on read. | source-verified |
| Scheduler / Night caller | None at this stage (the `competitors` TickSystem is stage 2). | source-verified |
| Persisted state and invariants | `FarmState.competitors?: CompetitorArenaState` (`src/farmbench/engine/state/types.ts` line 524; shape `src/farmbench/engine/state/advanced-systems-state.ts#CompetitorArenaState` / `#NpcCompetitorState`); validated by `src/farmbench/engine/state/invariants-advanced-systems.ts#assertCompetitors` / `#assertCompetitor` (unique ids, positive acres, bounded standing 0..100, optional percent fields). | source-verified |
| Observation / alert | `get_competitors` rows; `get_shared_market` summary; observation `elevator` slice and queue alerts read the same arena (stage 3). | source-verified |
| Ledger / NAV settlement | No ledger entry. The only NAV consequence is the score-time `npcCapacityNavAdjustmentCents` (stage 4). | source-verified |
| Exact source symbol | `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` (with `#competitorJitter`, `#competitorState`, `#createCompetitorArenaState`) | source-verified |

## Opening-economics arithmetic (seed `1`, default catalog)

`competitorJitter(key)` = first 12 hex digits of `sha256("farmbench-canonical-json-v1\0" + canonicalStringify({competitorJitter:key}))` divided by 2^48, mapped to [-1,1). For `npc-hansen` at seed `1` this is `0.319065` (source-derived arithmetic replicating the documented formula outside the engine; not a runtime probe). Therefore:

- `navCents = round(420,000,000 x (1 + 0.319065 x 0.02)) = 422,680,142` cents (bound 411,600,000..428,400,000).
- `standing = round(50 + 0.319065 x 5) = 52` (bound 45..55).
- `cashCents = round(422,680,142 x 0.22) = 92,989,631` cents (conservative behaviour: 22%).
- At the same seed the other rows open `npc-orchard` at 165,000,000 +/-2%, `npc-prairie` at 780,000,000 +/-2% and `npc-willow` at 52,000,000 +/-2%; `contractorBookedUnits` are 1,750 / 1,000 / 2,750 / 500 (sum 6,000).

## Findings

- **NH-17 (Low)** - `starting_parcel_ids` and `provenance` are schema-validated but have no runtime consumer; all four competitors claim the same 160-acre `hill_quarter_160` while declaring 2,000 acres combined.
- **NH-20 (Low)** - `competitor-arena.ts` header says competitors "never read the farm seed", but `competitorOpeningEconomics` keys jitter on `${seed}:${definition.id}`.

No Critical/High/Medium finding at this stage. Runtime behaviour (catalog load under the dispatcher) is **not re-probed**.
