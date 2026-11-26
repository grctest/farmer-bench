# Stage 2 — Best and worst relations and channel assignment

**Verdict: Not functional.** Standing bands are visible, but no standing-derived price/term change is applied on the co-op delivery path; a low-standing member gets the same deal as a high-standing one.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| `communityStandingBand` maps standing to a visible band | source-verified | `src/farmbench/engine/community.ts:88-95`, published by `communityReport` at `:263-297` and `get_community` (`tools/registry/community.ts:136`) | Observable / pass |
| Standing changes premium/terms in `coop_contract` | source-verified (absence) | `tools/registry/community.ts:205-215` `deliver_to_coop` uses plain `marketPrice`, not `counterpartySalePriceCents` (`engine/market-system.ts:934`) nor `communityTermsMultiplier` (`engine/community.ts:106`); `catalog/data/markets/markets.json#coop_contract` has no `price_premium_pct` | Effective / fail (OB-CR-05, OB-CR-06) |
| Best relations = on-time delivery + paid calls; worst = missed delivery + unpaid calls + low standing | source-verified (partial) | On-time delivery affects `marketSalePaths.counterpartyStanding` (`community.ts:269-303`, `engine/market-system.ts:645-757`); unpaid call only defers (`coop-system.ts:75-104`); neighbour standing never touched by co-op actions | Effective / fail (OB-CR-04, OB-CR-05) |
| Low-standing member faces worse terms or exclusion | source-verified (absence) | `deliver_to_coop` has no standing guard; `getBuyerStanding`/`buyerStandingBlock` (`engine/buyer-standing.ts:38-79`) are not consulted by `deliver_to_coop`; `sell_direct` rejects `coop` channel (`tools/registry/market-channels.ts:336-348`) | Reachable/Effective / fail |
| `communityStandingMultiplier`/`communityTermsMultiplier` have live callers, but only for neighbour trade and a NAV hint | source-verified | `tools/registry/community.ts:55-65`, `tools/work-order-planning.ts:349`, `engine/community.ts:1015-1017` (uncalled `communityStandingNavHint`) | Effective / partial (OB-CR-10) |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `get_community` (phase `*`), `get_reputation` (`community.ts:99`, accepts `counterpartyId`/`counterparty_id`/`id` via `stringArgAny`), `deliver_to_coop` (`lotId`/`lot_id`, `bushels`/`quantity`), `sign_marketing_contract` (`markets.ts:289`, generic `buyer` may be `coop_contract`, `type`, `qty`, `deliveryDay`, `deliverySlot`, `basisCentsPerUnit`, `floorPriceCentsPerUnit`, `capacityBu`, `maxMoisturePct`).
2. **Registration/availability predicate.** `communityToolEntries` (`community.ts:95`) and `marketsToolEntries`; `TOOL_REGISTRY` sorted once (`registry.ts:380`), duplicate check `:434`, `providerVisibleTools` `:520`, `availableToolsForState` `:498`.
3. **Handler.** `get_reputation` returns `getCounterpartyReputation(state, id)` plus `reputationBand` (`community.ts:105-133`); `deliver_to_coop` computes `standingDelta = deliveryWindowStandingDelta(daysLate)` from `delivery_miss:coop_contract` funds and writes only `counterpartyStanding['coop_contract']` (`community.ts:269-303`).
4. **Engine mutation.** `adjustNeighbourStanding` (`community.ts:299-323`) changes `neighbours[].standing` for complaint/trade/donate/tools; it is **never called** by a co-op delivery or call. `adjustReputation` (`engine/reputation.ts:119-151`) is likewise not invoked by `deliver_to_coop`. The only co-op-linked standing write is the isolated `marketSalePaths` map.
5. **Scheduler/Night caller.** `applyDeliveryWindowMisses` (`market-system.ts:645`) is a tick-system pass (`market-system.ts:256`) that lowers `counterpartyStanding` by `deliveryWindowStandingDelta` and posts a cash penalty, but the booking's buyer is canonicalized to `elevator` (OB-CR-03).
6. **Persisted state + invariants.** Standing lives in three places: `neighbours[].standing` (invariants `assertCommunity`), `reputation.counterparties[id].score` (`assertReputation`), and `marketSalePaths.counterpartyStanding[buyer]` (no cross-store consistency invariant). `COUNTERPARTY` (`reputation.ts:18-28`) contains `coop` but not `coop_contract`.
7. **Observation/alert.** `communityReport` publishes neighbour band; `get_market_standing` (`market-channels.ts:250-272`) publishes `counterpartyStanding`, `blacklistedBuyers`; `buildObservation` publishes co-op equity but not a standing band for the co-op (OB-CR-09).
8. **Ledger/NAV settlement.** `deliver_to_coop` posts sale and patronage regardless of standing; no standing-conditioned discount/surcharge reaches the ledger. NAV reads only `coop.equityCents` (`scoring.ts:150-151`).
9. **Exact source symbols.** `engine/community.ts#communityStandingBand`, `#communityTermsMultiplier`, `#adjustNeighbourStanding`, `engine/market-system.ts#counterpartySalePriceCents`, `#applyDeliveryWindowMisses`, `engine/buyer-standing.ts#getBuyerStanding`, `tools/registry/community.ts#deliver_to_coop`, `engine/reputation.ts#COUNTERPARTY`, `engine/direct-channels.ts#deliveryWindowStandingDelta`.
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

Best/worst relations are not simulated as differential economics for the co-op. The band is displayed, but the co-op sale outlet reads neither neighbour standing nor buyer standing, and the catalog channel carries no premium.
