# 01 — Identity, service ID and discovery

## Scope

The neighbour apiary identity (`neighbour-apiary` / "Willow Creek Apiary", kind `beekeeper`, 0.6 km west, standing 50), why it is not itself a bookable specialist, and the `manage_bees` `offers` / `accept_contract` / `inspect_contracts` path as the actual service surface. Check that standing and distance are discoverable and that no alias lets a caller book the apiary as a generic provider or forge its identity.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Neighbour identity and 0.6 km west standing 50 | `src/farmbench/catalog/data/community/neighbours.json` (`id: neighbour-apiary`, `kind: beekeeper`, `name: Willow Creek Apiary`, `distance_km: 0.6`, `bearing: west`, `standing: 50`) | source-verified |
| Neighbour bounds/validity | `src/farmbench/engine/state/invariants-community.ts` (kind vocabulary incl. `beekeeper`, standing 0..100, distance ≥ 0) | source-verified |
| Not a bookable specialist | `src/farmbench/engine/consultation.ts#SPECIALISTS` contains vet, agronomist, nutritionist, accountant, lawyer, union_rep — no beekeeper | source-verified |
| Sole registry entry | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (`manage_bees`, order 82, domain `apiary`, phase `M/A/E`) spread into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Provider visibility | `src/farmbench/tools/registry.ts#providerVisibleTools` / `#exportToolSchemas` — no placeholder flag on `manage_bees`; admitted | source-verified |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` + `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` — phase M/A/E; no `prerequisite` gate | source-verified |
| Action dispatch | `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` routes `offers` / `accept_contract` / `cancel_contract` / `inspect_contracts` to `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | source-verified |
| Counterparty naming | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` copies `counterpartyId`/`counterpartyName` from `state.neighbours.find(kind === 'beekeeper')` | source-verified |
| Standing and distance discoverable | `src/farmbench/engine/observe-views.ts` (`projectExternalities` / `neighbours` slice) and `buildObservationContext` | source-verified |
| Opportunity discovery | `src/farmbench/engine/profit-opportunities.ts` `id: 'pollination_contract'`, tool `manage_bees` | source-verified |
| Identity forgery check | `manageApiaryContracts` reads no caller-supplied counterparty/standing/name fields; the offer and contract values are derived from state | source-verified |

## End-to-end trace

`exportToolSchemas` → `manage_bees` schema exposes `action`, `offerId`, `hiveCount`, `fieldId`/`field_id`, `cropId`/`crop_id`, `contractId`/`contract_id` (from `src/farmbench/tools/input-schema-fallbacks.json`, `manage_bees` key). `availableToolsForState` admits it in morning/afternoon/evening for every farm regardless of apiary state. `invokeApiaryTool` → `manageApiaryContracts` handles `offers` → `pollinationOffers(state, context, fieldId, cropId)`; `inspect_contracts` returns `state.apiaryContracts`; `accept_contract` validates against freshly regenerated offers. No alias or registration lets a caller book the neighbour as a separate provider; there is no `providerId`/`specialistId` for the apiary.

## Verdict

**Partially functional.** The identity record, discovery and the single `manage_bees` booking surface are real and provider-visible. However the service is not a *neighbour-provided* service: `pollinationOffers` sources capacity from `state.apiary` (the farm's own colonies) and returns `[]` when the farm owns none, regardless of the neighbour apiary's standing or distance. The neighbour is only a name label on the offer/contract (`counterpartyId`/`counterpartyName`). An agent following the prompt persona ("contract pollination from the neighbour apiary") has no reachable way to buy the neighbour's colonies.

## Findings

- **F-02 (High)** — Willow Creek Apiary has no colony capacity and is never the provider; the offer path requires the farm's own apiary.
