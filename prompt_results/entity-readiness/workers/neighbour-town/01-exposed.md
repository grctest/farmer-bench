# Stage 1 — Identity and catalog (gate: Exposed)

**Gate:** exactly one registry entry; correct phase/domain; provider-visible;
exported schema admits every handler action, argument, alias and required
alternative; no placeholder or shadow registration.
**Stakeholder stages covered:** §3.1 Identity and catalog.

## Evidence matrix

| Check | Exact source evidence | Class |
|---|---|---|
| Catalog row exists and is persisted | `src/farmbench/catalog/data/community/neighbours.json`: `{"id":"neighbour-town","name":"Milltown","kind":"town","distance_km":2.5,"bearing":"south","standing":50}` | committed-artifact / source-verified |
| Row is loaded into live state | `src/farmbench/engine/scenario.ts#buildStartingState:752-765` maps `catalog.community.neighbours` through `createNeighbourState`; `invariants.ts:191 assertCommunity` validates it | source-verified |
| Donation-kind membership | `src/farmbench/engine/community.ts#counterpartyKindForNeighbour:113-119` returns `'community'` for `kind === 'town'`; `#DONATION_COUNTERPARTY_KINDS:94-97` = `['food_bank','town']` | source-verified |
| Reputation key exists and is seeded | `scenario.ts#buildStartingState:811-815` calls `createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbours.map(n => 'neighbour:'+n.id)])`, seeding `neighbour:neighbour-town` at 50 | source-verified |
| Writer of the key | `src/farmbench/engine/reputation.ts#recordCommunityReputation:444-458` writes `neighbour:${neighbourId}`; `src/farmbench/engine/community.ts#mirrorNeighbourReputation:771-786` and `src/farmbench/tools/registry/community.ts#mirrorNeighbourStanding:162-174` call it | source-verified |
| `COUNTERPARTY` does not contain a town key | `reputation.ts#COUNTERPARTY:16-40` lists elevator, processor, landlord, vet, …, inputSupplier — no `town`/`neighbour` member. The prompt's identity test is satisfied by the neighbour catalog + `recordCommunityReputation` branch, not by `COUNTERPARTY` | source-verified |
| Exactly one registration per tool | `src/farmbench/tools/registry.ts#communityToolEntries` spread once at `:202`; `#TOOL_BY_NAME:908-917` throws on duplicate name at module load | source-verified |
| Provider visibility | `registry.ts#isAgentAdmitted:962-964` and `#providerVisibleTools:968-969`; community entries set no `placeholder: true` and no `agentSafe: false` (`registry/community.ts:419-1972`) | source-verified |
| Exported schema/aliases | `registry.ts#exportToolSchemas:1157-1184`; `src/farmbench/tools/input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS:43-84` declares `donate` keys `neighbourId`/`neighbour_id`/`recipient`, `product`/`productId`, `lotId`/`lot_id`, `quantity`/`qty`, `amount*`; required alternative `donate: [['neighbourId','neighbour_id','recipient']]` at `registry.ts:494` | source-verified |
| Phase/domain | `get_community` (order 84) and `get_reputation` (order 83) are `domain: 'community'`, `phase: '*'`; `donate` (87), `share_equipment` (86), `return_equipment` (86.5), `trade_with_neighbour` (85), `file_complaint` (88) are `domain: 'community'`, `phase: 'M/A/E'` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_community`/`get_reputation` (read, phase `*`), `donate`, `share_equipment`, `return_equipment`, `file_complaint`, `trade_with_neighbour` (community domain, `M/A/E`). Provider schema is the closed fallback built from `input-schema-fallbacks.ts#fallbackArgKeysFor`; required key groups come from `registry.ts#REQUIRED_TOOL_ARGS`.
- **Registration/availability:** `registry.ts#TOOL_REGISTRY:844-905` (sorted once), `#TOOL_BY_NAME` uniqueness guard, `#providerVisibleTools` admission, `#availableToolsForState:1054-1088` (no `available`/`prerequisite` gate on community entries).
- **Handler:** `src/farmbench/tools/registry/community.ts#communityToolEntries:419-1972`.
- **Engine mutation:** `src/farmbench/engine/community.ts#createNeighbourState:201-231`, `#counterpartyKindForNeighbour`, `#resetFoodBankIntake:325-341`; `src/farmbench/engine/reputation.ts#createReputationState:518-526`.
- **Scheduler/Night caller:** none for identity; identity is consumed at opening by `buildStartingState` and validated by `assertStateInvariants`.
- **Persisted state/invariants:** `state.neighbours[]` and `state.reputation.counterparties['neighbour:neighbour-town']`; `invariants-community.ts#assertCommunity:17-70`, `#assertReputation:198`, `invariants.ts#assertStateInvariants:127-205`.
- **Observation/alert:** `observe-views.ts#externalitiesView:2158-2184` projects each neighbour row; `get_community` is the per-neighbour status tool.
- **Ledger/NAV settlement:** identity itself is not priced; NAV reads `state.neighbours[].standing` in `scoring.ts#environmentalQualityBreakdown:629-653`.
- **Exact symbols:** `neighbours.json` row `neighbour-town`; `community.ts#counterpartyKindForNeighbour`, `#DONATION_COUNTERPARTY_KINDS`; `reputation.ts#recordCommunityReputation`; `scenario.ts#buildStartingState`; `registry.ts#TOOL_BY_NAME`, `#providerVisibleTools`, `#exportToolSchemas`.
- **Evidence class:** source-verified and committed-artifact; no runtime probe.

## Assessment

**Fully functional (Exposed).** `neighbour-town` is a real, persisted catalog id
and a seeded counterparty reputation key, is in the donation allow-list, has one
registration per tool and a provider-closed schema. The `COUNTERPARTY` map has no
town member, but the prompt's identity test is an "or", satisfied by the neighbour
catalog and `recordCommunityReputation`. The bare-id read mismatch is tracked as
TWN-M2 in the observable stage, not as an exposure defect.
