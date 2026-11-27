# Stage 1 — Identity, role and reachability: co-op vs competitor

**Verdict: Fully functional for catalog identity; Not functional for a co-op-specific marketing-channel sale through `coop_contract`.** Identity is source-verified and the competitor is distinct; the `coop_contract` catalog entry has no live co-op-specific settlement path.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| `loadCommunityCatalog` loads `neighbour-coop` once with kind `coop`, 4.2 km north, standing 50 | source-verified | `src/farmbench/catalog/community.ts:9` `loadCommunityCatalog`; `src/farmbench/catalog/data/community/neighbours.json` entry `neighbour-coop`; `assertCommunityReferences` at `community.ts:27` | Exposed / pass |
| `findNeighbour` resolves the id uniquely | source-verified | `src/farmbench/engine/community.ts:173` `findNeighbour`; duplicate ids rejected at `catalog/community.ts:27-44` and `state/invariants-community.ts:14-45` | Reachable / pass |
| `get_community` exposes the neighbour with standing band | source-verified | `src/farmbench/tools/registry/community.ts:136-151` `get_community`; `engine/community.ts:263` `communityReport`, `:88` `communityStandingBand` | Observable / pass |
| `npc-prairie` is a distinct competing NPC farm, not the co-op | source-verified | `src/farmbench/catalog/data/competitors/competitors.json` id `npc-prairie` ("Prairie Grain Partners", 1120 acres, crop_ids corn/soybean); no tool alias resolves it to `neighbour-coop` | Exposed / pass |
| `coop_contract` channel exists, provider-visible | source-verified | `src/farmbench/catalog/data/markets/markets.json` id `coop_contract`, `channel_type: 'coop'`; `catalog/markets.ts:63` `assertChannelSlotRules`; `tools/registry.ts:520` `providerVisibleTools` | Exposed / pass |
| No co-op-specific sale outlet consumes the `coop_contract` channel | source-verified | `tools/registry/community.ts:154` `deliver_to_coop` never reads catalog channels; `tools/registry/market-channels.ts:336-348` `sell_direct` rejects `coop` channel types; `tools/registry/markets.ts:289` `sign_marketing_contract` is generic forward | Effective / fail (OB-CR-06) |
| Haulled distance for co-op contradicts 4.2 km neighbour | source-verified | `tools/registry/logistics.ts:95` and `engine/task-assignments.ts:242` `coop_contract: 28` km vs neighbours.json `distance_km: 4.2` | Effective / fail (OB-CR-07) |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `get_community` (`tools/registry/community.ts:136-151`), phase `*`; fallback args from `COMMON_TOOL_ARG_KEYS` (`tools/input-schema-fallbacks.ts:422`, `:574`) — no co-op-specific argument. `deliver_to_coop` (`:154-321`), phase `M/A/E`, handler args `lotId`/`lot_id`, `bushels`/`quantity`; both keys are expressible through the merged fallback inventory (`tools/input-schema-fallbacks.json` `all` contains `lotId`, `lot_id`, `bushels`, `quantity`), though the tool has no dedicated `TOOL_ARG_KEYS_BY_NAME` entry (OB-CR-11). `get_market_channels` (`tools/registry/quotes.ts:258`) publishes channel rows and routes `coop`-type channels to `sell_spot` at `:300`.
2. **Registration/availability predicate.** `communityToolEntries` at `tools/registry/community.ts:95`; assembled once into `TOOL_REGISTRY` (`tools/registry.ts:380`), duplicate names rejected at `:434-436`, placeholders hidden by `providerVisibleTools` at `:520-522`. Neither entry declares `available` or `prerequisite`, so `availableToolsForState` (`:498-517`) exposes them in M/A/E by phase only.
3. **Handler.** `get_community` returns `communityReport(state)`. `deliver_to_coop` resolves a `bu` lot, checks `bushels <= lot.quantity`, requires `extendedSystems.coop`, prices with `marketPrice(state.market, marketCrop(lot.productId))` (`community.ts:205-215`), then calls `sellSpotLot` (`:216-226`).
4. **Engine mutation.** Read-only for `get_community`. `deliver_to_coop` consumes inventory via `sellSpotLot` (`engine/markets.ts:654-768`), posts cash patronage and equity patronage (`community.ts:230-268`), increments `coop.equityCents` and `cashPatronageCents`, and writes `marketSalePaths.counterpartyStanding['coop_contract']` (`:287-303`).
5. **Scheduler/Night caller.** None for identity. Patronage settlement continues at Night via `patronageNight` (`engine/finance/transfers-night.ts:42-140`), wired from `settlementSweepsNight` (`engine/finance-system.ts` composition, `lending-night.ts:94-129`).
6. **Persisted state + invariants.** Neighbour identity fields in `NeighbourState` (`engine/state/community-state.ts:11-31`); validated by `assertCommunity` (`engine/state/invariants-community.ts:7-45`) and catalog `assertCommunityReferences` (`catalog/community.ts:27`). Co-op seam in `state/types.ts:238-244`. No invariant binds `coop.equityCents` to the `coop_equity` ledger balance.
7. **Observation/alert.** `communityReport` bands neighbour standing (`community.ts:263-297`); `get_reputation` (`community.ts:99-135`) returns the reputation graph. `buildObservation` emits a `coop` block only when the seam exists (`engine/observe.ts:1363-1369`, `:1789-1800`).
8. **Ledger/NAV settlement.** `deliver_to_coop` posts `cash`/`coop_patronage` and `coop_equity`/`coop_patronage` (`community.ts:232-268`). NAV reads `coopEquityValueCents(state.extendedSystems.coop.equityCents)` (`engine/scoring.ts:150-151`, `:559`).
9. **Exact source symbols.** `catalog/community.ts#loadCommunityCatalog`, `catalog/community.ts#assertCommunityReferences`, `engine/community.ts#findNeighbour`, `engine/community.ts#communityReport`, `engine/community.ts#communityStandingBand`, `tools/registry/community.ts#communityToolEntries`, `tools/registry/community.ts#deliver_to_coop`, `tools/registry.ts#TOOL_REGISTRY`, `tools/registry.ts#providerVisibleTools`, `tools/registry.ts#availableToolsForState`, `engine/state/invariants-community.ts#assertCommunity`.
10. **Evidence class.** All source-verified; runtime not re-probed.

## Stage conclusion

The agent can uniquely identify the co-op neighbour and distinguish it from `npc-prairie`, but the advertised `coop_contract` channel is a catalog entry with no exclusive co-op settlement path: `deliver_to_coop` ignores it and `sell_direct` refuses `coop` type. The 4.2 km catalogue distance is not used by co-op haul economics.
