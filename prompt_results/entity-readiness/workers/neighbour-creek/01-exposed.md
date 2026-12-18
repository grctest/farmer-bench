# Stage 1 — Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible;
exported schema admits every handler action, argument, alias and required
alternative; no placeholder or shadow registration.

**Stakeholder identity:** `neighbour-creek` = Cedar Creek, `kind: water_body`,
`distance_km: 0.4`, `bearing: south`, `sensitive_crop: false`, `water_body:
true`, `standing: 50` — `src/farmbench/catalog/data/community/neighbours.json`.
It is loaded into state by `scenario.ts#buildStartingState` (lines 752–765)
through `community.ts#createNeighbourState` (201–231), and its reputation key
`neighbour:neighbour-creek` is pre-seeded by `scenario.ts` (811–815) via
`reputation.ts#createReputationState` (518–526).

## Evidence matrix

| Check | Evidence (exact source symbol / location) | Class |
|---|---|---|
| Catalog row exists with water body 0.4 km south, `water_body: true` | `catalog/data/community/neighbours.json`, `neighbour-creek` row | source-verified |
| Catalog → state mapping preserves `distance_km`, `bearing`, `water_body`, `standing` | `engine/scenario.ts#buildStartingState` 752–765; `engine/community.ts#createNeighbourState` 201–231 | source-verified |
| Reputation key `neighbour:neighbour-creek` exists at opening | `engine/scenario.ts` 811–815; `engine/reputation.ts#createReputationState`, `recordCommunityReputation` (444–458) | source-verified |
| Standing is persisted state, not a hard-coded display name | `NeighbourState.standing` in `engine/state/types.ts`; `engine/community.ts#adjustNeighbourStanding` 550–573 | source-verified |
| Setback identity constants | `engine/community.ts#WATER_SETBACK_NEIGHBOUR_ID` = `'neighbour-creek'` (913), `#WATER_SETBACK_MIN_DISTANCE_M` = `30` (914) | source-verified |
| Public tools registered exactly once | `tools/registry/community.ts#communityToolEntries`: `get_reputation` (423), `get_community` (492), `trade_with_neighbour` (881), `file_complaint` (1616), `respond_to_complaint` (1772), `get_drift_risk` (1904); uniqueness asserted in `tools/registry.ts#TOOL_BY_NAME` (908–917) | source-verified |
| Provider visibility | `tools/registry.ts#isAgentAdmitted` (962–964), `#providerVisibleTools` (968–970); none of the entries set `placeholder`/`agentSafe:false` | source-verified |
| Schema/alias parity | `tools/registry.ts` 598 (`get_reputation` aliases), 602–607 (`file_complaint`, `respond_to_complaint` aliases); `tools/input-schema-fallbacks.ts` 63, 74, 190–191 (`trade_with_neighbour`, `get_reputation`); exported by `#exportToolSchemas` (1157+) | source-verified |
| Phases/domain | `get_reputation`/`get_community`/`get_drift_risk` phase `'*'`, domain `community`; the three action tools phase `'M/A/E'`, domain `community` | source-verified |

## Complete trace

- **Public tool/action + exact schema:** `get_reputation(counterpartyId|counterparty_id|id)`, `get_community()`, `get_drift_risk(cropId|crop, fieldId|field_id, windMs, windDirectionDeg, bufferM)`; `file_complaint(neighbourId|neighbour_id, kind, magnitude)`, `respond_to_complaint(complaintId|complaint_id|noticeId, neighbourId|neighbour_id, kind)`.
- **Registration/availability predicate:** single `communityToolEntries` list; `TOOL_REGISTRY` sort + `TOOL_BY_NAME` duplicate check; `isAgentAdmitted` = `placeholder !== true && agentSafe !== false`; schemas canonicalized and alias-expanded at registry construction. No `available`/`prerequisite` gates on the creek reads.
- **Handler / engine mutation / Night caller:** identity only at this stage; readers in stage 2, writers in stage 3.
- **Persisted state and invariants:** `assertCommunity` validates unique id, `water_body` kind, boolean `waterBody`, integer 0..100 standing (`state/invariants-community.ts#assertCommunity` 17–66); `assertReputation` validates the graph record (199–232).
- **Observation/alert, ledger/NAV:** see stages 4–6.
- **Evidence class:** all source-verified; no runtime probe.

## Assessment

**Pass.** The stakeholder is a real, unique, provider-visible catalog id with a
persisted state row and reputation key. One caveat is carried forward as a
finding, not an exposure failure: querying the **bare** id `neighbour-creek`
through `get_reputation` falls through to a fabricated neutral record instead
of the `neighbour:neighbour-creek` row (NCR-A1, stage 5).
