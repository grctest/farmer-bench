# Stage 1 — Identity and catalog

Verifies that `landlord-hansen` is a real catalog id or reputation key with persisted state, not a display name.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Catalog / reputation key exists | `get_community` / `get_reputation` with `counterpartyId='landlord-hansen` (via `landlordReputationKey(state, leaseId)` → `lease.landlordId`)'` | order 83/84, phase `*`, one registration | read-only; `findNeighbour` or `getCounterpartyReputation` | none (seed-time state) | `catalog/data/community/landlords.json` row id `landlord-hansen`, 40 acres; `engine/lease-shared.ts#NAMED_LANDLORD_ID:11` | `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179` | none for identity itself | catalog/data/community/neighbours.json + landlords.json; engine/reputation.ts#COUNTERPARTY:18; engine/scenario.ts:512-577 | source-verified |
| State is persisted, not hard-coded | no setter tool for identity | n/a | `createNeighbourState` / `createReputationState` | opening scenario build | state.neighbours / state.reputation.counterparties; assertCommunity + assertReputation | communityReport / reputation view | NAV reads standing only | engine/community.ts#createNeighbourState:189; engine/reputation.ts#createReputationState:303; invariants-community.ts:12,195 | source-verified |
| Exactly one registry entry per read tool | `get_community`, `get_reputation` | TOOL_BY_NAME throws on duplicate (registry.ts:453-462) | communityToolEntries order 83/84 | n/a | n/a | n/a | n/a | tools/registry/community.ts:271-352; tools/registry.ts#TOOL_REGISTRY:401 | source-verified |

## Full trace

**Public tool/action and exact schema.** `get_community` is phase `*`, generated closed schema from `input-schema-fallbacks.json`; `get_reputation` accepts `counterpartyId` in its published schema and additionally `counterparty_id`/`id` in its handler (CF-03). Registration: community entry orders 83/84.

**Registration and availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401` builder, `orderedTools` spread of `communityToolEntries` at `:194`; `TOOL_BY_NAME` uniqueness check at `:453`. `providerVisibleTools():541` / `exportToolSchemas():607`; generated closed schemas come from `fallbackInputSchema():256` + `withRequiredArgs():373` over `tools/input-schema-fallbacks.json`. `availableToolsForState():519` filters `toolsForPhase():502`; community entries declare `phase: 'M/A/E'` (or `'*'` for reads) and no `available`/`prerequisite`, so they are admitted in every open phase

**Dispatcher path.** `runner/tool-validation.ts#validateToolArgs:39` uses `validationInputSchema ?? inputSchema`; `registry-types.ts#normalizeToolArgKeys:311` mirrors snake_case ids at the invoke boundary; `runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888` validates at `:1191`

**Handler and engine mutation.** Identity is written only at scenario construction: `catalog/data/community/landlords.json` row id `landlord-hansen`, 40 acres; `engine/lease-shared.ts#NAMED_LANDLORD_ID:11`. `engine/scenario.ts:574-577` pre-seeds `createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbours.map(n => `neighbour:${n.id}`)])`, so `landlord-hansen` (via `landlordReputationKey(state, leaseId)` → `lease.landlordId`)` exists at neutral 50 before any tool call.

**Scheduler/Night and invariants.** `engine/tick.ts#runTick:80` fixed order; `finance-system.ts#financeNight` runs `communityComplaintsNight` (incl. `applyCommunityComplaintEvents`/`resetFoodBankIntake` at `finance/lifecycle-night.ts:24,29`) and `inspectionLotteryNight`. `engine/state/invariants.ts#assertStateInvariants:98` calls `assertCommunity:12`, `assertFoodBankIntake:70`, `assertCommunityEquipmentLoans:140`, `assertReputation:195` from `invariants-community.ts`

**Observation / ledger / NAV.** `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179`. `engine/scoring.ts#environmentalQualityBreakdown:336` prices `state.neighbours[].standing` at `:397-410` with `STANDING_CENTS_PER_POINT = 400` (:244) and a separate landlord bucket at `:423`; `scoreFarmRun:930` consumes it

**Stage conclusion.** catalog id `landlord-hansen` in `landlords.json` (40 acres) and `NAMED_LANDLORD_ID = 'landlord-hansen'`; **the opening lease omits `landlordId`** (`engine/scenario.ts#buildStartingState:357-362`), so the named key is only bound after a `create_lease` is a stable, unique, persisted identity. No home-life attributes exist or are required. Critically, the starting lease does not bind the named id (`scenario.ts#buildStartingState:357-362` omits `landlordId`), so the opening key resolves to generic `landlord` (LH-00).

## Stage verdict

**Fully functional.**

Gates: Exposed pass; Reachable pass; Executed pass (seed read); Effective pass; Observable pass; Settled pass; Repeatable not probed.
