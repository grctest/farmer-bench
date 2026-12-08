# Stages 1-3: identity, relations, standing credential

## Evidence matrix

| Stage | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariant | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 Identity | `get_community` (no args), `get_reputation{counterpartyId}` | community domain, phase `*`, no prerequisite | `communityToolEntries.get_community`, `.get_reputation` | none (read) | n/a | `neighbours[]` seeded from catalog | returns id/kind/standing/band/distance/bearing | none | `catalog/community.ts#loadCommunityCatalog`; `goods/neighbours.json` coop block; `registry/community.ts:472-489` | source-verified |
| 1 Competitor distinct | `get_shared_market` | competitors domain | foundation | none | n/a | competitor catalog ids | arena report | none | `catalog/data/competitors/competitors.json:32` (`npc-prairie`) | source-verified |
| 1 Channel reachable | `schedule_delivery{dest}`, `deliver_to_coop` | logistics/community, phase `M/A/E`, no prerequisite | `logisticsToolEntries.schedule_delivery`; `communityToolEntries.deliver_to_coop` | scheduled item; sale | haul/settle | `scheduled[]`, `marketSalePaths` | `SLOT_FULL`, `OUT_OF_HOURS` codes | cash via `sellSpotLot` | `markets.json:44-62`; `logistics.ts:1262-1365`; `community.ts:494-854` | source-verified |
| 2 Best/worst relations | `coop_contract` premium | channel `price_premium_pct:2` | `deliver_to_coop` | premium only if band >= friendly | n/a | `neighbour.standing`, `marketSalePaths.counterpartyStanding` | `premiumEligible`, `coopNeighbourBand` in data | price uplift | `registry/community.ts:660-674,835-840`; `community.ts:132-153` | source-verified |
| 3 Standing credential | `get_reputation`, `deliver_to_coop`, `coop_capital_call` | phase `*` / `M/A/E` | `adjustNeighbourStanding`; `adjustReputation` | bounded `clampStanding` 0..100 | default/failure paths | `neighbours[].standing`; `reputation.counterparties['neighbour:neighbour-coop']`, `coop_contract` | band + score published | none | `community.ts:570-593`; `reputation.ts:18-42,205-253`; `negotiation.ts:31-66` | source-verified |

## Trace

- Catalog seeds exactly one `neighbour-coop` (kind `coop`, 4.2 km north, standing 50) and the loader
  rejects duplicate ids (`catalog/community.ts:38-53`). `findNeighbour` is an id lookup
  (`community.ts:235-240`), so the co-op resolves uniquely.
- `npc-prairie` exists only in the competitor catalog (`competitors.json:32`), a separate NPC farm.
  `counterpartyKind` maps `coop_contract`, `coop` and `neighbour-coop` to `coop_buyer` and only
  `npc-` ids to `npc_farm` (`negotiation.ts:31-39`), so the marketing partner is never conflated with
  the competitor.
- Standing is bounded and persisted. `communityStandingBand` maps 0..100 to ally/friendly/neutral/
  strained/hostile (`community.ts:132-139`); `communityStandingMultiplier` (sale) and
  `communityTermsMultiplier` (purchase) both read the persisted standing (`community.ts:142-153`).
- The `coop_contract` premium is zero unless the co-op neighbour band is at least `friendly`
  (`registry/community.ts:664-674`). A low-standing member therefore gets spot-equivalent terms,
  not the same premium.
- `COUNTERPARTY.coop` and `COUNTERPARTY.coopContract` are pre-seeded by `createReputationState`
  (`reputation.ts:38-40,483-491`), so `get_reputation` exposes the co-op key from opening.
- `COOP_PREMIUM_MIN_NEIGHBOUR_STANDING = 65` is exported and reported but the eligibility test is the
  band comparison, not the constant (`registry/community.ts:127,665-667,836`). The two agree today
  (friendly starts at 65) but the constant is not the authority - see finding COOP-L1.
