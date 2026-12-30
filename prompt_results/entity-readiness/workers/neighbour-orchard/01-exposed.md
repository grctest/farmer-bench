# 01 — Exposed: identity, catalog and tool registration

Question: is `neighbour-orchard` a real catalog id and reputation key with a single, correctly registered public tool surface?

## Identity and catalog

| Claim | Evidence | Class |
|---|---|---|
| `neighbour-orchard` exists as a first-class neighbour record with id `neighbour-orchard`, name `Orchard Ridge`, kind `farm`, 45 acres, crop `pumpkin`, distance 1.2 km, bearing `east`, `sensitive_crop: true`, `water_body: false`, opening `standing: 50` | `src/farmbench/catalog/data/community/neighbours.json` (entry 2) | source-verified |
| The catalog is validated and loaded by the community loader; `crop_id` must resolve against the crop catalog | `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `src/farmbench/catalog/loader.ts` (`community.neighbours[...] crop_id references unknown crop`) | source-verified |
| The opening scenario copies the catalog into persisted state via `createNeighbourState` (id, name, kind, acres, distanceKm, bearing, sensitiveCrop, waterBody, standing, cropId) | `src/farmbench/engine/scenario.ts#buildStartingState` (`const neighbours = catalog.community.neighbours.map(...)`, `neighbours` written into state) | source-verified |
| A neighbouring reputation key is pre-seeded for every catalog neighbour: `neighbour:neighbour-orchard` | `scenario.ts#buildStartingState` (`createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbours.map((neighbour) => \`neighbour:${neighbour.id}\`)])`) | source-verified |
| Neighbour standing is persisted state, not a display name | `FarmState.neighbours[].standing` (`src/farmbench/engine/state/types.ts`), validated by `assertCommunity` (`src/farmbench/engine/state/invariants-community.ts#assertCommunity`: standing is a safe integer 0..100) | source-verified |
| `COUNTERPARTY` does not hard-code a per-neighbour entry; neighbour ids are dynamic catalog ids represented by the `neighbour:<id>` reputation key | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (contains elevator/processor/landlord/vet/... but no neighbour id) and `#recordCommunityReputation` (writes `neighbour:${neighbourId}`) | source-verified |

Note: the prompt's phrase "`COUNTERPARTY`/`recordCommunityReputation` or the neighbour catalog exposes `neighbour-orchard`" is satisfied by the neighbour catalog plus the seeded `neighbour:neighbour-orchard` reputation key. It is not a member of the static `COUNTERPARTY` object, and that is by design.

## Public tool surface for this stakeholder

Static registry introspection (`exportToolSchemas`, no dispatcher call) found exactly one registration for each of the community tools below (`reg = 1`), no placeholder/shadow registration:

| Tool | Order | Phase | Action | Handler entry | Availability predicate |
|---|---|---|---|---|---|
| `get_community` | 84 | `*` | `get_community` | `src/farmbench/tools/registry/community.ts#communityToolEntries` (order 84) | `isAgentAdmitted` only (always available) |
| `get_reputation` | 83 | `*` | `get_reputation` | same file (order 83) | always available |
| `get_drift_risk` | 91 | `*` | `get_drift_risk` | same file (order 91) | always available |
| `trade_with_neighbour` | 85 | `M/A/E` | `trade` | same file (order 85) | phase gate only |
| `share_equipment` | 86 | `M/A/E` | `share_equipment` | same file (order 86) | phase gate only |
| `return_equipment` | 86.5 | `M/A/E` | `return_equipment` | same file (order 86.5) | phase gate only |
| `donate` | 87 | `M/A/E` | `donate` | same file (order 87) | phase gate only; species kind gate inside handler/`DONATION_COUNTERPARTY_KINDS` |
| `file_complaint` | 88 | `M/A/E` | `file_complaint` | same file (order 88) | phase gate only |
| `respond_to_complaint` | 90 | `M/A/E` | `respond_to_complaint` | same file (order 90) | phase gate only |
| `negotiate_lease` | 89 | `M/A/E` | `negotiate_lease` | same file (order 89) | phase gate only; landlord/lease state check inside handler |
| `deliver_to_coop` | 84.5 | `M/A/E` | `deliver_to_coop` | same file (order 84.5) | phase gate only |

Registration comes through `communityToolEntries` spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`, `...communityToolEntries`). `TOOL_BY_NAME` throws on a duplicate at module load, and the static introspection confirmed one entry per name.

## Schema parity (source-verified, static validation only)

| Tool | Provider schema admits handler inputs? | Gap |
|---|---|---|
| `get_reputation` | yes — `counterpartyId`/`counterparty_id`/`id`, required alternative `['counterpartyId','counterparty_id','id']` | none |
| `get_community` | yes (no required input) | none |
| `trade_with_neighbour` | yes — `action`, `neighbourId`/`neighbour_id`, `product`/`productId`, `quantity`/`qty` | accepts `counterparty_id` (fallback alias inventory) but handler reads only `neighbourId`/`neighbour_id`; `normalizeToolArgKeys` maps `counterparty_id` → `counterpartyId`, which the handler does not read |
| `share_equipment` | yes — `neighbourId`, `machineId`, `direction`, `feeCents` (echoed) | none for the handler inputs |
| `return_equipment` | yes — `loanId`, `machineId`, `neighbourId` | none |
| `file_complaint` | yes — `neighbourId`, `kind`, `magnitude` | none |
| `respond_to_complaint` | yes — `complaintId`, `neighbourId`, `kind` | none |
| `get_drift_risk` | **partial** — handler reads `cropId`/`crop`, `fieldId`, `windMs`, `windDirectionDeg`, `bufferM`; schema admits `crop_id`, `field_id`, `windMs`, `windDirectionDeg` but **not `bufferM`** | static `validateToolArgs({crop_id:'pumpkin', bufferM:30})` returns `additionalProperties` rejection, so the advertised mitigation argument is unreachable |
| `negotiate_lease` | yes — `leaseId`, `managerId` | none |

Provider schemas are built by `providerVisibleTools`/`exportToolSchemas` and validated by `src/farmbench/runner/tool-validation.ts#validateToolArgs`. The migration fallback schema is wide (e.g. `share_equipment` and `donate` expose a large shared key vocabulary), which is documented in `lat.md/tool-plumbing.md` as the provisional migration surface; it is a schema-hygiene concern, not a missing handler argument, except for `get_drift_risk.bufferM` which is genuinely rejected.

## Stage 1 verdict

- Identity/catalog: **passes** (source-verified). 45 acres pumpkin, 1.2 km east, `sensitive_crop: true`; persisted in `state.neighbours`; mirrored key `neighbour:neighbour-orchard` seeded.
- Exposure: **mostly passes**; one advertised argument (`get_drift_risk.bufferM`) is rejected by the exported schema and one advertised alias (`trade_with_neighbour.counterparty_id`) is accepted by validation but not read by the handler.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Single registry entry per tool | yes (reg=1) | source-verified |
| Correct phase/domain | yes (community; reads `*`, mutations `M/A/E`) | source-verified |
| Provider-visible | yes (`providerVisibleTools`/`exportToolSchemas`) | source-verified |
| Schema admits every handler action/argument/alias | **no** — `get_drift_risk.bufferM`, `trade_with_neighbour.counterparty_id` | source-verified (static validation) |
| Placeholder/shadow registration | none | source-verified |
| Catalog record matches prompt | yes | source-verified |
| State persisted, not display name | yes (`state.neighbours[]`, validated) | source-verified |
