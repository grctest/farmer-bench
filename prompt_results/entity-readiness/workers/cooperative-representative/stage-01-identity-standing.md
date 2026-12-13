# Stage 01 - Identity, relations and standing (stages 1-3)

Evidence class: **source-verified** throughout. Runtime behaviour not re-probed.
Fixed setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 1 - Identity, role and reachability: co-op vs competitor

**Verdict: fully functional.**

- Catalog: `src/farmbench/catalog/data/community/neighbours.json:70-79` declares
  `neighbour-coop`, name "Prairie Growers Co-op", kind `coop`, 4.2 km, north,
  standing 50. `loadCommunityCatalog` (`src/farmbench/catalog/community.ts:9`)
  loads it and `assertCommunityReferences` (`:39`) rejects duplicate ids, so
  `findNeighbour` (`src/farmbench/engine/community.ts:235`) resolves it uniquely.
- The competing NPC is a different catalog entity:
  `src/farmbench/catalog/data/competitors/competitors.json:32-44` is
  `npc-prairie` / "Prairie Grain Partners" (1,120 acres, aggressive). No source
  alias joins the two: a case-insensitive search for "prairie" finds only the
  co-op name, the NPC competitor, Prairie Processing (an unrelated processor) and
  the Prairie PCA lender.
- Classification is id-derived, not caller-supplied:
  `counterpartyKind` (`src/farmbench/engine/negotiation.ts:21-66`) returns
  `coop_buyer` for `coop_contract`, `coop` and `neighbour-coop`, and `npc_farm`
  for anything starting `npc-`. `deliver_to_coop` re-checks
  `counterpartyKind(COOP_DELIVERY_BUYER_ID) !== 'coop_buyer'`
  (`src/farmbench/tools/registry/community.ts:561`).
- `get_community` (`registry/community.ts:486`) projects every neighbour through
  `communityReport` (`engine/community.ts:476`): id, name, kind, standing, band,
  complaints, distance, bearing. `get_reputation` (`:417`) special-cases
  `neighbour:` ids and returns the neighbour's live standing plus
  `counterpartyKindForNeighbour`.
- `coop_contract` channel: `src/farmbench/catalog/data/markets/markets.json:43-63`
  (type `coop`, 2% premium, 4,000 units/day, morning slot) and
  `src/farmbench/catalog/data/grain-handling/receiving.json:16-18` (6,000 bu/day
  receiving). It is visible through `get_elevator_matrix` and ranked haul
  destinations; `deliver_to_coop` is registered once
  (`registry/community.ts:505`, order 84.5).

**Evidence matrix**

| Field | Value | Source |
|---|---|---|
| Tool | `deliver_to_coop` | `registry/community.ts:505` |
| Schema | generated closed schema admitting `lotId/lot_id/bushels/quantity` | `tools/input-schema-fallbacks.json` (`deliver_to_coop`) |
| Availability | phase `M/A/E`, no state prerequisite in registry | `registry/community.ts:509` |
| Handler gate | membership required (else `PRECONDITION_FAILED` + `join_coop`) | `:531-540` |
| Wrong-entity guard | `counterpartyKind(...) === 'coop_buyer'` | `:561` |
| Neighbour display | `get_community` -> `communityReport` | `registry/community.ts:486`; `engine/community.ts:476` |

## Stage 2 - Best and worst relations and channel assignment

**Verdict: partially functional.**

- `communityStandingBand` (`engine/community.ts:132`) maps standing to
  `ally >= 85`, `friendly >= 65`, `neutral >= 35`, `strained >= 15`, else
  `hostile`. `communityStandingMultiplier` (`:142`) prices 0.95-1.05 and
  `communityTermsMultiplier` (`:150`) moves 0.001/point around the 50 baseline.
- Premium assignment: `deliver_to_coop` requires the co-op neighbour's band to be
  at least `COOP_PREMIUM_NEIGHBOUR_BAND` = `friendly`
  (`registry/community.ts:117,676-688`), i.e. standing >= 65; otherwise the
  channel's 2% premium is dropped. This is the "better relation, better deal"
  mechanic and it works in that direction.
- Best relation also pays more: every settled delivery adds `standingDelta`
  (+2 on time, `-min(15, 5+daysLate)` late) to both
  `marketSalePaths.counterpartyStanding['coop_contract']` and
  `neighbours[neighbour-coop].standing` through `mirrorNeighbourStanding`
  (`registry/community.ts:157-169,788-834`); on-time deliveries therefore raise
  the premium gate over time.
- Worst relation: complaints dock neighbour standing 12 per default complaint
  (`recordNeighbourComplaint`, `engine/community.ts:650`), and a defaulted
  capital call docks 10 (`coop-system.ts:263-274`). But a **missed delivery
  window** docks only the delivery-standing store
  (`engine/market-system.ts:1042-1050,1125-1138`), never the neighbour standing
  that gates the premium. A member with many missed windows keeps the 2%
  premium while their buyer score falls. That is COOP-M4 in
  [findings-and-fixes.md](./findings-and-fixes.md).
- Exclusion exists but through a different store: `buyerStandingBlock`
  (`engine/buyer-standing.ts:160`) blacklists at blended score < 15, and
  `deliver_to_coop` checks it (`registry/community.ts:571`). Because the
  delivery store starts at 70 and each miss costs at most 15, exclusion is
  reachable only after many misses or capital-call defaults.

## Stage 3 - Standing as the gating credential and buyer standing

**Verdict: partially functional (split authority).**

- `COUNTERPARTY` (`engine/reputation.ts:16-43`) includes `coop: 'coop'` and
  `coopContract: 'coop_contract'`; `createReputationState` seeds every value at 50.
- `get_reputation(counterpartyId: 'coop_contract')` returns only the reputation
  record and band (`registry/community.ts:455-468`). It does not show the
  delivery standing or the neighbour standing.
- `getBuyerStanding` (`engine/buyer-standing.ts:103-157`) blends reputation with
  `marketSalePaths.counterpartyStanding` (average) and carries delivery-miss
  penalty and blacklist cause. `deliver_to_coop` reports that band
  (`registry/community.ts:858-866`), while its premium uses neighbour standing.
- `adjustNeighbourStanding` (`engine/community.ts:570`) clamps 0..100, persists
  `lastInteractionYearIndex/Day`, and is mirrored into
  `reputation['neighbour:neighbour-coop']` by
  `recordCommunityReputation` (`engine/reputation.ts:459`).
- No caller can inject standing or premium: `deliver_to_coop` reports
  `standing/premium/price/priceCentsPerBu` as `ignoredArgs`
  (`registry/community.ts:548-553`), and `coop_capital_call` reports
  `callPct/call/dueDay/dueYearIndex` as ignored (`registry/finance.ts:2115-2121`).

**Cross-check:** three persisted co-op standing stores exist
(`neighbours[].standing`, `reputation['coop_contract']`,
`marketSalePaths.counterpartyStanding['coop_contract']`) and no single read or
write covers all three (COOP-H1).
