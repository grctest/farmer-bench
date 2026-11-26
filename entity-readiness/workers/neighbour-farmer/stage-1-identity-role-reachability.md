# Stage 1 — Identity, role and reachability

This stage verifies that the Hansen neighbour and the separate NPC farm load from catalog, are distinct, are exposed to the agent, and are reachable without hidden prerequisites.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `neighbour-hansen` loads once as kind `farm`, 160 acres, `crop_id=corn`, 0.8 km north, standing 50 | `get_community` (no args); generated schema keys from `TOOL_ARG_KEYS_BY_NAME['get_community']` + common keys | `communityToolEntries` order 84, phase `*`, no `available`/`prerequisite`, one registry entry | `invoke` returns `communityReport(state)`; no mutation | none required (read tool) | `state.neighbours` built by `createNeighbourState` in `buildStartingState` | `communityReport` neighbours list: id/kind/standing/band/complaints/distance/bearing | none | `catalog/community.ts#loadCommunityCatalog:9`, `#assertCommunityReferences:27`, `catalog/data/community/neighbours.json:5`, `engine/scenario.ts#buildStartingState:466` | source-verified |
| `findNeighbour` resolves the id uniquely | `trade_with_neighbour`, `share_equipment`, `donate`, `file_complaint`, `respond_to_complaint` all accept `neighbourId`/`neighbour_id` | each entry phase `M/A/E` | `findNeighbour(state, neighbourId)` reads `state.neighbours` (persisted) | n/a | ID uniqueness enforced by `assertCommunityReferences` and `invariants-community.ts` | unknown id returns `UNKNOWN_NEIGHBOUR` (specific, non-destructive) | n/a | `engine/community.ts#findNeighbour:173`, `catalog/community.ts#assertCommunityReferences:27` | source-verified |
| NPC `npc-hansen` is a distinct entity: 640 acres, NAV 420,000,000¢, 3 crew, 6 machines, 35% contractor, conservative, corn/soy/wheat | `get_competitor_arena` / observation `elevator` view (see stage 4) | `createCompetitorArenaState` gated by `config !== undefined && (!isCanonicalStandardConfig(config) || options.competitors === true)` | `competitorState` copies catalog fields into `NpcCompetitorState` | `createCompetitorSystem` tick is a no-op when `state.competitors === undefined` | `state.competitors` absent on `createRun({seed})` standard | observation `elevator` view reads `state.competitors?.elevatorSlots ?? []` | NPC NAV advanced by behaviour-based bps only when arena seeded | `catalog/data/competitors/competitors.json:5`, `engine/competitor-arena.ts#competitorState:65`, `#createCompetitorArenaState:115`, `engine/facade.ts#createRun:163`, `engine/run-config.ts#isCanonicalStandardConfig:318` | source-verified |

## Full trace (source-first)

**Public tool/action and exact schema.** The agent can call `get_community` (no arguments, phase `*`) and `get_reputation` (schema exposes `counterpartyId`/`counterparty_id`/`id`). Both are registered once in `communityToolEntries` (`src/farmbench/tools/registry/community.ts#communityToolEntries:95`), assembled into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY:380`), visible through `providerVisibleTools()` (line 520) and `exportToolSchemas()` (line 586). Community tools have generated closed schemas from `fallbackInputSchema` (registry.ts:243) using `fallbackArgKeysFor` (input-schema-fallbacks.ts:574); dispatch validation uses the broad `validationInputSchema` (`validationSchemaFor`, registry.ts:221) enforced by `validateToolArgs` (`runner/tool-validation.ts#validateToolArgs:39`).

**Registration/availability predicate.** `get_community`/`get_reputation` are phase `*` with no `available` predicate and no `prerequisite`, so `availableToolsForState` (registry.ts:498) always admits them. The mutation tools are phase `M/A/E`, also with no availability predicate, so no hidden state gates the relationship.

**Handler and engine mutation.** `get_community.invoke` (community tool registry:145) returns `communityReport(state)`. Identity is materialised at opening by `buildStartingState` (engine/scenario.ts:466) mapping every catalog neighbour through `createNeighbourState` (engine/community.ts:140). The NPC farm is materialised separately by `createCompetitorArenaState` (engine/competitor-arena.ts:115).

**Scheduler/Night caller.** None required for reads. The NPC tick `createCompetitorSystem` (competitor-arena.ts:134) is installed in `createSession` (runner/dispatcher.ts:400) but returns state unchanged when `state.competitors` is undefined.

**Persisted state and invariants.** `state.neighbours` is validated by `assertStateInvariants` → `invariants-community.ts` (unique ids, integer standing 0–100, `complaints >= 0`). `state.competitors` is validated by `invariants-advanced-systems.ts` when present.

**Observation/alert.** `buildObservation` publishes `externalities.neighbours` with id/distance/bearing/sensitiveCrop/standing (`observe-views.ts#...:1075`). The band and complaint count are available through `get_community`.

**Ledger/NAV settlement.** Identity itself posts nothing. Scoring values neighbour standing through `standingCents` (`scoring.ts#environmentalQualityBreakdown:366`); NPC NAV is a separate competitor field advanced in `createCompetitorSystem.run`.

## Stage verdict

- Relationship side (`neighbour-hansen` identity, uniqueness, `get_community`, reachability): **Fully functional — source-verified**.
- NPC side (`npc-hansen` as a live standard-run competitor): **Not functional — source-verified**. In `createRun({seed})` the competitor arena is never seeded because `config` is undefined and no caller passes `options.competitors === true` (NF-03). This is a core-work-capability gap, not a home-life gap.

Gates: Exposed pass (relationship) / fail (NPC absent); Reachable pass (relationship) / fail (NPC); Executed n/a reads; Effective pass (relationship identity); Observable pass; Settled pass (standing carries NAV adjustment); Repeatable not probed.
