# Stage 1 - Identity, service ID and discovery

**Gate (Exposed/Reachable):** the neighbour apiary `Willow Creek Apiary` exists once as a `beekeeper` neighbour at the published distance/standing, is **not** itself a bookable specialist, and the real service (`manage_bees` actions `offers` / `accept_contract` / `inspect_contracts`, dispatched through `manageApiaryContracts`) is registered exactly once, provider-visible, and its exported schema admits every handler action and argument without an alias that lets a caller book the apiary as a generic provider or forge its identity.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Neighbour identity | `neighbour-apiary` is `"Willow Creek Apiary"`, `kind: "beekeeper"`, `acres: 2`, `distance_km: 0.6`, `bearing: "west"`, `sensitive_crop: true`, `standing: 50` (`src/farmbench/catalog/data/community/neighbours.json:29-38`) | source-verified |
| Neighbour seeded into state | `buildStartingState` maps every catalog neighbour through `createNeighbourState` (`src/farmbench/engine/scenario.ts:752-765`); standing is clamped, not invented (`src/farmbench/engine/community.ts:201-231`) | source-verified |
| Distance/standing discoverable | `projectExternalities` publishes `id`, `kind`, `name`, `distanceKm`, `bearing`, `sensitiveCrop`, `standing` for every neighbour (`src/farmbench/engine/observe-views.ts:2158-2184`) | source-verified |
| Beekeeper counterparty exists | `COUNTERPARTY.beekeeper = 'beekeeper'` (`src/farmbench/engine/reputation.ts:33`), seeded with all counterparties at run creation (`src/farmbench/engine/scenario.ts:810-816`) | source-verified |
| Apiary is not a hireable specialist | `PUBLISHED_CONTRACTOR_SERVICES` is `till, plant, combine_harvest, spraying, hauling, trucking, tiling` - no apiary/beekeeping service (`src/farmbench/tools/registry/advanced-systems.ts:179-187`); `hire_contractor` has no apiary branch | source-verified |
| Only neighbour interaction is generic product trade | `TRADE_COUNTERPARTY_KINDS` includes `beekeeper`, consumed by `trade_with_neighbour` for catalog products (`src/farmbench/engine/community.ts:99-102`; `src/farmbench/tools/registry/community.ts:880-902`) - no pollination booking through it | source-verified |
| Exactly one tool registration | One `manage_bees` entry at order 82, domain `apiary`, phase `M/A/E`, no `available`/`prerequisite` predicate (`src/farmbench/tools/livestock/apiary.ts:40-52`); `TOOL_BY_NAME` throws on duplicates (`src/farmbench/tools/registry.ts`) | source-verified |
| Provider-visible in every relevant phase | Not in `LIVESTOCK_ONLY_TOOLS` and not a placeholder, so `availableToolsForState` admits it in morning/afternoon/evening without an apiary (`src/farmbench/tools/registry.ts:1041-1088`) | source-verified |
| Contract actions route to the real handler | `invokeApiaryTool` sends `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` to `manageApiaryContracts` (`src/farmbench/tools/livestock/apiary.ts:13-31`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts:212-581`) | source-verified |
| Exported provider schema covers the handler | The live `exportToolSchemas()` entry admits only `action, cancelFeeCents, colonies_foraging, contract_id, extraStorageKg, from_day, inspect, offerId, smokeIndex, smokeTaintPct, storageBookedLb, supers_on, verb, dry_run`. It omits `colonyId`, `hiveCount`, `fieldId`, `cropId`, `site` and `siteKind`, which the handler reads (`registry-apiary-contracts.ts:348-350`; `registry-livestock-bees-actions.ts:96-97`) | runtime-probed (one-off pure schema export; no dispatcher, test or model provider) |
| No identity alias | No registered tool takes a beekeeper/apiary id as a service; the apiary neighbour id appears only in community/trade/observation paths | source-verified |
| Discovery lever is honest | The `pollination_contract` profit lever is labelled "Review pollination offers and lease beekeeper colonies for bloom" and requires "a neighbour beekeeper and a pollination-sensitive stand" (`src/farmbench/engine/profit-opportunities.ts:155-159`, `:563-575`) - but the offers come from the farm's own apiary and the lever's predicate does not require one | source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees` (`action: manage`, domain `apiary`, phase `M/A/E`). Contract actions: `offers` (`fieldId?`, `cropId?`), `accept_contract` (`offerId`, `hiveCount`, `fieldId?`, `cropId?`), `cancel_contract` (`contractId`), `inspect_contracts` (none).
- **Registration and availability predicate:** single entry in `apiaryToolEntries` (`src/farmbench/tools/livestock/apiary.ts:40-52`); no state predicate and no domain prerequisite, so it is advertised from the opening even with `apiary: []`.
- **Handler:** `manageApiaryContracts` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:212`).
- **Engine mutation:** `pollinationOffers` computes offers from `state.fields` stands and `state.apiary` capacity (`:59-208`); `accept_contract` writes `apiaryContracts`, `apiarySeams`, ledger and `finance.cashCents` (`:346-578`).
- **Scheduler/Night caller:** none at booking; the apiary tick system settles at Night (`src/farmbench/engine/tick.ts:26-43`; `src/farmbench/engine/bees.ts:1051-2048`).
- **Persisted state and invariants:** `FarmState.apiaryContracts` (optional `ExtendedFarmSystems` field, `src/farmbench/engine/state/types.ts:486`), `apiarySeams` (`:541`), validated by `assertApiaryContracts` (`src/farmbench/engine/state/invariants.ts:165`) and `assertApiarySeams` (`src/farmbench/engine/state/invariants-foundation.ts:42`).
- **Observation/alert:** neighbour block above; apiary observation carries per-colony `settlementRisk`/`deliveryBasis` (`src/farmbench/engine/observe-views.ts:4472-4489`); no contract-specific alert.
- **Ledger/NAV settlement:** booking deposit at acceptance and final settlement at `endDay` Night; apiary asset and cash enter NAV (`src/farmbench/engine/scoring.ts:805-808`, `:838-857`).
- **Exact source symbols:** `createNeighbourState`, `projectExternalities`, `apiaryToolEntries`, `invokeApiaryTool`, `manageApiaryContracts`, `pollinationOffers`, `COUNTERPARTY`, `TRADE_COUNTERPARTY_KINDS`, `PUBLISHED_CONTRACTOR_SERVICES`.
- **Evidence class:** source-verified, except the exported schema row which is runtime-probed as noted.

## Assessment

**Partial.** The neighbour identity, distance, bearing and standing are correct and discoverable, the apiary is not registered as a contractor service, and `manage_bees` is a single provider-visible registration. The service identity is nevertheless wrong: the offer capacity is the farm's own apiary (`state.apiary`), the contract reserves the farm's own colonies and pays the farm, and the neighbour is only a name used later for standing - there is no path that books colonies from Willow Creek Apiary. The provider schema also cannot express the required `hiveCount` (or a `colonyId` for any colony action), so the booking surface is not fully exposed to a native schema-driven caller. See BEE-H2, BEE-H3, BEE-M7, BEE-L7 and BEE-A1.
