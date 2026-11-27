# Stage 3 — Standing as the gating credential, and buyer standing

**Verdict: Partially functional.** Buyer-standing machinery exists and is used by spot and contract outlets, but the co-op delivery path does not consult it, `COUNTERPARTY` omits `coop_contract`, and the named `negotiation.ts#counterpartyKind` function does not exist.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| `COUNTERPARTY` includes the co-op/buyer key | source-verified (false) | `src/farmbench/engine/reputation.ts:18-28` lists `coop: 'coop'`; `COOP_DELIVERY_BUYER_ID = 'coop_contract'` at `engine/coop.ts:26` is absent from `COUNTERPARTY` | Exposed / fail (OB-CR-05) |
| `get_reputation` reports buyer standing | source-verified (partial) | `tools/registry/community.ts:99-133` returns reputation graph or one counterparty; neutral fallback for unseen `coop_contract` via `engine/reputation.ts:84-92` | Observable / partial |
| `adjustNeighbourStanding` moves co-op standing through a bounded persisted delta | source-verified | `engine/community.ts:299-323`, clamped 0..100 at `:444-450`; live callers exist but none is the co-op delivery/call path | Executed / partial |
| `counterpartyKind` classifies the co-op correctly | source-verified (false) | No function `counterpartyKind` exists in `engine/negotiation.ts`; only a session field `counterpartyKind: input.profile.counterparty_kind` at `:224`, typed at `state/advanced-systems-state.ts:70` | Exposed / fail (OB-CR-05) |
| Contract handler reads standing-derived terms | source-verified (partial) | `engine/marketing-contracts.ts:1040` uses `getBuyerStanding`; `engine/market-system.ts:934-940` applies `reputationPriceMultiplier`; `deliver_to_coop` (`community.ts:205-226`) uses raw `marketPrice` | Effective / partial |
| No caller can inject standing or premium arbitrarily | source-verified | `deliver_to_coop` reads no caller price/standing; `sell_spot` rejects caller price args (`markets-tool-sell-spot.ts:64-72`, `:129-137`); `get_coop_equity` ignores caller `equityCents`/`haircutPct` (`finance.ts:1177-1193`) | Effective / pass |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `get_reputation` (`counterpartyId` alias set at `community.ts:107-112`), `get_market_standing` (no args, `market-channels.ts:250`), `deliver_to_coop` (`lotId`, `bushels`), `sign_marketing_contract` (`buyer: 'coop_contract'` accepted as any catalog channel). No tool exposes a standing setter.
2. **Registration/availability predicate.** `communityToolEntries` (`community.ts:95`), `marketChannelsToolEntries`; phase `*`/`M/A/E`; no `available`/`prerequisite` gates; `TOOL_REGISTRY` duplicate and placeholder checks (`registry.ts:434,520`).
3. **Handler.** `get_reputation` returns `getCounterpartyReputation` + `reputationBand`. `getBuyerStanding` (`buyer-standing.ts:38-76`) blends reputation score with `marketSalePaths.counterpartyStanding[buyer]`, adds blacklist and delivery-miss penalty.
4. **Engine mutation.** `adjustReputation` (`reputation.ts:119`) writes bounded score/defaults/violations. `adjustNeighbourStanding` (`community.ts:299`) writes bounded neighbour standing. `deliver_to_coop` writes only `counterpartyStanding['coop_contract']` (`community.ts:295-303`) with seed 70 default (`community.ts:277`).
5. **Scheduler/Night caller.** `applyDeliveryWindowMisses` (`market-system.ts:645`) moves `counterpartyStanding` on missed delivery bookings; `buyerStandingBlock` gates sale outlets (`market-system.ts:...`, `market-channels.ts:301`). Neither path is reached from `deliver_to_coop`.
6. **Persisted state + invariants.** `reputation.counterparties`, `neighbours`, `marketSalePaths.counterpartyStanding` validated independently (`invariants-community.ts#assertCommunity`, `#assertReputation`); no invariant asserts a co-op standing is consistent across them.
7. **Observation/alert.** `get_reputation`, `get_market_standing`, `buildObservation` co-op block (`observe.ts:1789-1800`) — the latter omits standing.
8. **Ledger/NAV settlement.** Standing only changes price/terms; it is not valued. `reputationPriceMultiplier` is applied in `counterpartySalePriceCents` for spot/contract outlets but not in `deliver_to_coop`.
9. **Exact source symbols.** `engine/reputation.ts#COUNTERPARTY`, `#adjustReputation`, `#getCounterpartyReputation`, `engine/buyer-standing.ts#getBuyerStanding`, `#buyerStandingBlock`, `engine/community.ts#adjustNeighbourStanding`, `#clampStanding` (private), `engine/direct-channels.ts#clampStanding`, `tools/registry/community.ts#get_reputation`, `#deliver_to_coop`, `engine/negotiation.ts#createNegotiationSession` (only field `counterpartyKind`).
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

The standing credential is fragmented: the neighbour's 50, the reputation graph's `coop` 50, and the co-op buyer's 70 are three different numbers. The co-op delivery outlet reads only the third and does not gate on any of them, so a low-standing member receives the same price and access as a trusted one.
