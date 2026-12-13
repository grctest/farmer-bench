# Stage 01 - Identity, relations and standing (stages 1-3)

Evidence class: **source-verified**. Runtime behaviour not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 1 - Identity, role and reachability

**Verdict: partially functional (identity exists; no named person entity).**

- Reputation key: `COUNTERPARTY.elevator = 'elevator'`
  (`src/farmbench/engine/reputation.ts:16-43`), seeded at 50 by
  `createReputationState` (`:533-541`). `get_reputation` exposes it
  (`src/farmbench/tools/registry/community.ts:417-475`).
- Buyer contact: `elevator-staff` is the `buyer_contact_id` of `spot_elevator`
  (`catalog/data/markets/markets.json:36`) and is folded to `elevator` for
  standing by `buyerStandingKey` (`engine/buyer-standing.ts:26-36`). It is a
  string id only: no catalog entity, name, role record or person profile exists
  (ELEV-M1). `counterpartyKind('elevator-staff')` returns `buyer`
  (`engine/negotiation.ts:21-66`).
- Channel: `spot_elevator`, 13 crop ids, morning/afternoon slots, no premium
  (`markets.json:10-40`). `get_elevator_slots` is registered once
  (`registry/foundation.ts:221`) and invokes `elevatorSlotReport`
  (`:994-1010,1231-1233`).
- The `elevator-staff` reputation record itself is seeded but never moved by
  sales (recorded under `elevator`, `engine/buyer-standing.ts:180-186`), so
  `get_reputation('elevator-staff')` is a stale duplicate view (ELEV-L1).

## Stage 2 - Best and worst relations and sale assignment

**Verdict: fully functional.**

- Standing shifts terms: `getBuyerStanding` (`buyer-standing.ts:103-157`)
  returns `priceMultiplier`/`termsMultiplier` from
  `reputationPriceMultiplier`/`reputationTermsMultiplier`
  (`engine/reputation.ts:109-117`) times the regulator compliance factor.
  `applyReputationTermsToSettlement` (`engine/elevator.ts:1312`) applies it once
  per ticket with a `reputationAlreadyApplied` guard.
- Best relations: conforming on-time sales call `recordBuyerSale` ->
  `recordSaleReputation` (`buyer-standing.ts:180-186`), which raises the score
  and therefore the price/terms multiplier. Worst relations: missed windows
  lower the delivery standing (`engine/market-system.ts:1042-1050`), and a
  blended score below 15 is `blacklisted`, which `buyerStandingBlock` turns into
  `BUYER_SUSPENDED` before any sale (`buyer-standing.ts:160-176`).
- Negotiation profile: `neg-buyer-standard`
  (`catalog/data/negotiation/profiles.json:20-37`, `counterparty_kind: buyer`,
  4 rounds, 1.5%/1% concessions, 20% relationship weight, 10% reservation
  spread, 5-day expiry) is selected by `open_negotiation` when the caller passes
  `counterpartyKind: 'buyer'` or `profileId: 'neg-buyer-standard'`
  (`registry/advanced-systems.ts:375-390`). A buyer profile forces the
  counterparty to `elevator-staff` (`:420-427`), and `relationshipScore` comes
  from `getBuyerStanding` (`:447-455`). The negotiated price is consumed by
  `settle_negotiated_sale` (`:586+`), so the sale tools do route to it - but
  through a differently gated path (ELEV-H1).

## Stage 3 - Standing as the gating credential and reputation

**Verdict: fully functional.**

- The elevator sale handler reads standing through the shared accessor
  (`registry/logistics.ts:1593`; `getBuyerStanding`), whose key folds
  `elevator-staff` to `elevator`.
- Scores are bounded 0..100 (`REPUTATION_MIN_SCORE/MAX_SCORE`,
  `reputation.ts:82-84`), persisted in `state.reputation.counterparties`, and
  banded (`reputationBand`, `:99-106`). `adjustReputation` clamps and persists
  with last reason/day.
- Price effects are bounded: the price multiplier spans 0.95-1.05 and terms
  0.9-1.1 around 50 (`reputation.ts:109-117`).
- Caller injection is rejected: `settle_elevator` ignores caller
  `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu`
  (`registry/logistics.ts:1580-1595,2085-2095`), and `buildSettlementTicket`
  throws if a pre-adjusted price and a multiplier are both supplied
  (`engine/elevator.ts:986-995`).

## Evidence matrix

| Stage | Public surface | Registration | Handler | Engine mutation | Persisted | Observation | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | `get_reputation`, `get_elevator_slots` | `registry/community.ts:417`; `registry/foundation.ts:221` | same | none (read) | reputation graph | `get_market_standing`, slices | source-verified |
| 2 | `sell_spot`, `settle_elevator`, negotiation tools | `registry/markets-tool-sell-spot.ts:128`; `registry/advanced-systems.ts:358,500,586` | same | reputation + delivery standing | `state.reputation`, `marketSalePaths` | `buyerStaffView`, alert slices | source-verified |
| 3 | `settle_elevator` | `registry/logistics.ts:1420` | same | `recordBuyerSale` | reputation graph | `get_market_standing` | source-verified |
