# Stage 1 — Identity and catalog (Exposed gate)

## Scope

`neighbour-creek` (neighbour creek / Cedar Creek, `water_body`) must be a real catalog id and a
persisted state record with a 0.4 km south water body flagged `water_body: true`, exposed as a
reputation key, with one valid registry entry per interaction tool and provider-visible schemas.

## Evidence matrix

| Field | Value | Class |
|---|---|---|
| Catalog record | `src/farmbench/catalog/data/community/neighbours.json:40-49`: `id: "neighbour-creek"`, `name: "Cedar Creek"`, `kind: "water_body"`, `distance_km: 0.4`, `bearing: "south"`, `sensitive_crop: false`, `water_body: true`, `standing: 50` | source-verified |
| Catalog schema | `src/farmbench/catalog/schemas.ts:743,774` admits `water_body` kind and `water_body` boolean | source-verified |
| State load | `src/farmbench/engine/scenario.ts:746-761` maps the catalog into `createNeighbourState({... waterBody: neighbour.water_body ...})` (`community.ts:229`) | source-verified |
| Persisted standing field | `NeighbourState.standing` on `state.neighbours` (validated by `assertCommunity`, `invariants-community.ts:18-70`) | source-verified |
| Reputation key | `createReputationState([... Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbours.map(n => 'neighbour:'+n.id)])` (`scenario.ts:805-810`) → `neighbour:neighbour-creek` pre-seeded at 50 | source-verified |
| `COUNTERPARTY` | `reputation.ts:19-46` has no neighbour entry; neighbour keys use the `neighbour:<id>` prefix built by `neighbourReputationKey` (`community.ts:1172`) and `recordCommunityReputation` (`reputation.ts:444-458`) | source-verified |
| Reputation range | `DEFAULT_REPUTATION_SCORE = 50` (`reputation.ts:64`), `REPUTATION_MIN_SCORE..MAX = 0..100`, `reputationBand` (`reputation.ts:104-112`) `trusted ≥85 / good ≥65 / neutral ≥35 / watch ≥15 / blacklisted` | source-verified |
| Registry entries | `get_community` (order 84, `community.ts:497`), `get_reputation` (83, `:428`), `get_drift_risk` (91, `:1950`), `trade_with_neighbour` (85, `:910`), `file_complaint` (88, `:1662`), `respond_to_complaint` (90, `:1816`) — one entry each; `TOOL_BY_NAME` throws on duplicates (`registry.ts`) | source-verified |
| Provider visibility | none carry `placeholder: true`/`agentSafe: false`; `providerVisibleTools()` admits them (`registry.ts:1000-1008`) | source-verified |
| Availability predicate | `availableToolsForState` (`registry.ts:1092-1130`): no `available`, no `prerequisite`, no livestock gate → admitted in their declared phases; `get_community`/`get_reputation`/`get_drift_risk` are `phase: '*'`; `trade_with_neighbour`/`file_complaint`/`respond_to_complaint` are `'M/A/E'` | source-verified |
| Display name persistence | name/bearing/distance come from the persisted `NeighbourState` row; `WATER_SETBACK_NEIGHBOUR_ID` (`community.ts:916`) is a lookup constant only, with a fallback to any `water_body`/`waterBody` neighbour (`:931-937`) | source-verified |

## Provider-facing schemas (from `input-schema-fallbacks.json` + `COMMON_TOOL_ARG_KEYS`)

- `get_community`: no required args (`action`, common keys) — handler reads none.
- `get_reputation`: `counterpartyId` (`counterpartyId`, `counterparty_id`, `id` via `CROSS_CUTTING_HANDLER_ARG_KEYS`) — handler reads `stringArgAny(input,'counterpartyId','counterparty_id','id')`.
- `get_drift_risk`: `fieldId`/`field_id`, `cropId`, `crop_id`, `bufferM`/`buffer_m`, `windMs`, `windDirectionDeg`, `distanceToSensitiveM` (caller wind/distance are echoed in `ignoredArgs`).
- `file_complaint`: `neighbourId`/`neighbour_id`, `kind`, `magnitude` (clamped 0.5–1.5).
- `respond_to_complaint`: `complaintId`/`complaint_id`, `noticeId`/`notice_id`, `kind`, `neighbourId`/`neighbour_id`.
- `trade_with_neighbour`: `action`, `neighbourId`, `product`/`productId`, `quantity`/`qty`.

## Gate result

**Exposed — pass.** Exactly one registration per tool, correct domain (`community`), provider-visible,
schemas admit handler arguments and aliases, and the catalog id + `neighbour:neighbour-creek`
reputation key exist in persisted state rather than as a hard-coded display name.
