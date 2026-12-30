# Stage 3 — Standing as the gating credential and reputation

## Scope
Verify `get_reputation` exposes elevator standing, the sale handler reads the `COUNTERPARTY.elevator` key, standing is bounded/persisted and shifts price/terms within a published band, and no caller can inject standing or override the buyer's price.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Sale handler resolves standing for the destination | `logistics.ts#settle_elevator` → `getBuyerStanding(state, dest)`, `buyerStandingBlock` | source-verified |
| Aliases fold: `spot_elevator`, `elevator-staff`, `elevator` → one authority | `buyer-standing.ts#standingKeyForBuyer`, `#buyerStandingKey` | source-verified |
| Blended score = mean(reputation, delivery standing), clamped | `buyer-standing.ts#getBuyerStanding` | source-verified |
| Regulator standing folded into buyer terms (bounded, neutral=1) | `buyer-standing.ts#regulatorComplianceFactor` | source-verified |
| Standing bounded 0..100 | `reputation.ts#clampScore` | source-verified |
| Caller standing/relationship override ignored in negotiation | `advanced-systems.ts#openNegotiationTool` (`ignoredArgs`) | source-verified |
| Caller price/basis/premium ignored in settlement | `logistics.ts#settle_elevator` (`ignoredArgs`) | source-verified |
| Standing persisted on the canonical key after sale | `buyer-standing.ts#recordBuyerSale` → `recordSaleReputation` | source-verified |
| Price/terms band spans 5% / 10% | `reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier` | source-verified |

## Gate trace

- **Exposed:** standing reads exist as `get_reputation`, `get_market_standing`, `buyerStaffView` (in `get_community`/`get_reputation`), and `slices.elevator`/sales observation.
- **Reachable:** the score is seeded at 50 for every `COUNTERPARTY` key and moves on sales (`recordBuyerSale`).
- **Executed:** `settle_elevator` computes `buyerScore = standing.score` and feeds it to `settledLotPriceCents` → `reputationPriceMultiplier`.
- **Effective:** a low standing lowers pay and can blacklist; a high standing raises pay. Caller values cannot set `counterpartyScore` (derived from state).
- **Observable:** `buyerReputationScore`, `buyerStanding`, `reputationTermsMultiplier` in the settle result; `buyerStaffView` shows band/multiplier; `get_reputation` shows score/band.
- **Settled/durable:** reputation state is bounded and re-checked by invariants (`invariants-standing-reload.ts` guards `elevator-staff` folding).
- **Repeatable:** each new sale adjusts again.

## Verdict

**Functional.** Standing is a real, state-derived, bounded, persisted gating credential. Callers cannot inject a score or price. (Observation of the buyer behind the `spot_elevator` channel might not surface the band naming `spot_elevator`; not a blocker.)
