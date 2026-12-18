# Gate 1 — Exposed (identity & catalog)

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration. For this entity: a real catalog id/reputation key with 45 acres of pumpkin at 1.2 km east and `sensitive_crop: true`.

**Stakeholder stage 1** (Identity and catalog) is covered here.

## Evidence matrix

| Check | Evidence (current source) | Class |
|---|---|---|
| Catalog row is exact | `src/farmbench/catalog/data/community/neighbours.json`: `id=neighbour-orchard`, `name=Orchard Ridge`, `kind=farm`, `acres=45`, `crop_id=pumpkin`, `distance_km=1.2`, `bearing=east`, `sensitive_crop=true`, `water_body=false`, `standing=50` | source-verified |
| Seeded into state, not a display name | `src/farmbench/engine/scenario.ts#buildStartingState` (~752–765) maps catalog rows through `community.ts#createNeighbourState` (~200–231) into `state.neighbours`; `assertStateInvariants` called at ~831 | source-verified |
| Reputation key exists and is persisted | `scenario.ts#buildStartingState` (~811–815) seeds `reputation.counterparties['neighbour:neighbour-orchard']` at 50 via `createReputationState`/`defaultCounterpartyReputation` (`reputation.ts#123–133`, `#517–526`) | source-verified |
| `COUNTERPARTY` coverage | `reputation.ts#COUNTERPARTY` (~16–40) has no static neighbour key — neighbour identity is the catalog id plus dynamic `neighbour:<id>`; `recordCommunityReputation` (`reputation.ts#444–458`) writes that key | source-verified |
| Exactly one registration per tool | `tools/registry.ts#TOOL_BY_NAME` (~908–917) throws on duplicate names at module load; `communityToolEntries` (`tools/registry/community.ts#419`) registers each community tool once; `communityElevatorSlotEntry` (~409–415) returns the foundation entry rather than cloning it | source-verified |
| Correct phase/domain | `get_reputation`/`get_community`/`get_drift_risk` are `phase: '*'`, domain `community`; mutation entries are `phase: 'M/A/E'` (registry ~423–1967) | source-verified |
| Provider-visible and schemas exported | `tools/registry.ts#providerVisibleTools` (~968–970) filters placeholders via `#isAgentAdmitted`; `#exportToolSchemas` (~1157–1171) projects the same set; `PLACEHOLDER_TOOL_NAMES` (~1136) excludes gated placeholders | source-verified |
| Schema admits handler arguments/aliases | `input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS` (~43–84) declares `neighbourId`/`neighbour_id`/`recipient` for `donate`, `trade_with_neighbour`, `share_equipment`; `#CROSS_CUTTING_HANDLER_ARG_KEYS` (~190–228) covers `get_reputation`, `file_complaint`, `respond_to_complaint`, `negotiate_lease`; `registry.ts#REQUIRED_TOOL_ARGS` (~494, ~598–607) has required alternatives for `donate`, `get_reputation`, `share_equipment`, `file_complaint`, `respond_to_complaint`; `normalizeToolArgKeys` (`registry-types.ts#279`, `#297`, `#354`) mirrors `neighbour_id`/`counterparty_id` | source-verified |
| No shadow registration for discovery | `get_community` (84) and `get_reputation` (83) are the only neighbour reads in the community group; foundation reads do not duplicate them | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_community` (action `get_community`, phase `*`, no required args, closed generated schema); `get_reputation` (action `get_reputation`, required alternative `['counterpartyId','counterparty_id','id']`, aliases in `TOOL_ARG_ALIASES`); both domain `community`.
- **Registration and availability predicate:** `communityToolEntries` in `src/farmbench/tools/registry/community.ts`; no `available`/`prerequisite` gate on these reads, so `availableToolsForState` (`registry.ts#1054–1088`) admits them in every phase for the default opening.
- **Handler:** `#get_reputation` (registry ~429–486) and `#get_community` (~498–506) call `communityReport` / `communityObservationBlock` from `engine/community.ts`.
- **Engine mutation:** none — read-only.
- **Scheduler/Night caller:** none; `buildObservation` calls the same helpers via `observe-views.ts#2150`.
- **Persisted state and invariants:** `state.neighbours[]` and `state.reputation.counterparties['neighbour:neighbour-orchard']`; validated by `assertCommunity` and `assertReputation` (`state/invariants-community.ts#47–49`, `#200–232`) via `assertStateInvariants`.
- **Observation/alert:** `observe.ts#Observation.environmentalQuality.neighbours` carries `standing`, `distanceKm`, `bearing`, `sensitiveCrop`; `community` block carries band and complaint chain.
- **Ledger/NAV settlement:** none at discovery; standing later priced in `scoring.ts#environmentalQualityBreakdown` (~629–653).
- **Exact source symbols:** as tabled above; evidence class **source-verified**.

## Assessment

**Pass.** The stakeholder is a real, exact catalog record persisted in state with a seeded reputation key; the discovery tools are registered once, provider-visible, correctly phased and schema-complete. The one material caveat is downstream, not exposure: `NO-M3` means a call using the *bare* catalog id (`neighbour-orchard`) does not resolve to this key and instead receives a fabricated neutral record — see [05-observable-recoverable.md](05-observable-recoverable.md). Nothing here claims runtime dispatch success (not re-probed).
