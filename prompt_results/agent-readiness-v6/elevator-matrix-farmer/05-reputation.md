# Stage 5 — Reputation

**Verdict: Partially functional.** A completed sale persists a state-derived standing that later settlements read, and a missed window lowers the same buyer's delivery standing. But the one settlement authority applies two different reputation multipliers, drops the regulator-compliance component, and the ranking/observation surfaces read a different seam than settlement.

## Evidence context

seed `1` (not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Gate matrix

| Gate | Result | Evidence / symbol |
|---|---|---|
| Exposed | Yes — `get_reputation` (order 83, phase `*`, domain `community`), `get_market_standing` (order 80, phase `*`, domain `markets`) each registered once | `community.ts#communityToolEntries`, `market-channels.ts:442` |
| Reachable / executable | Yes | both are read-only handlers |
| Effective | Partial — reputation changes cash at settlement, but `get_market_standing` publishes only the raw `counterpartyStanding` seam; the blended score is not observable from one tool | `market-channels.ts:448-460`, `buyer-standing.ts#getBuyerStanding` |
| Observable | Partial | `get_reputation` exposes score/band; `get_market_standing` exposes delivery standing and blacklist |
| Settled/durable | Yes — `recordBuyerSale` writes `state.reputation.counterparties[...].score` once per sale; `applyDeliveryWindowMisses` writes `counterpartyStanding` at Night | `buyer-standing.ts:243-253`, `market-system.ts:1040-1115` |

## Complete trace

1. **Standing authority** — `buyer-standing.ts#getBuyerStanding` (153-214) resolves one key per buyer (`buyerStandingKey`, `standingKeyForBuyer` fold `spot_elevator`, staff contact and `elevator` into one record). It reads `getReputationScore`, a raw delivery standing from `marketSalePaths.counterpartyStanding`, blends `score = round((reputationScore + deliveryStanding)/2)`, folds `regulatorComplianceFactor` (0.25 weight on `reputationPriceMultiplier`, neutral 50 → 1), computes `deliveryMissPenaltyCents` from the `delivery_miss:<buyer>` funds marker, and derives `priceMultiplier`/`termsMultiplier` (lines 202-207). Bands use `reputationBand` with `REPUTATION_TRUSTED_MIN_SCORE = 85` (`reputation.ts:90-100`).
2. **Sale write** — `settle_elevator` calls `recordBuyerSale(sale.state, dest, finalRevenue)` (`logistics.ts:1964`), which forwards to `recordSaleReputation` (`reputation.ts:252-259`, +2 for ≥50,000c else +1). The write lands on the canonical key read by `getBuyerStanding`.
3. **Price/terms read at settlement** — `settledLotPriceCents` applies `reputationPriceMultiplier(score)` (`market-sale-paths.ts:624-637`); `settle_elevator` then applies `applyReputationTermsToSettlement` (`elevator.ts:1307-1318`, `reputationTermsMultiplier`). These are **two distinct multipliers** (1.02 × 1.04 at score 70). `sell_spot` applies only `destStanding.priceMultiplier` (`markets-tool-sell-spot.ts:457-463`).
4. **Delivery-miss effect** — `applyDeliveryWindowMisses` lowers `counterpartyStanding[buyer]` by `deliveryWindowStandingDelta(daysLate)` and posts an 8c/bu cash penalty at Night (`market-system.ts:1045-1080, 1102-1115`). Because `getBuyerStanding` blends that seam into `score`, a missed window **does change later settlement price** (not merely a notice). The separate `delivery_miss:<buyer>` funds marker is never written by any current path (only read at `buyer-standing.ts:181` / `direct-channels.ts:171`, cleared at `logistics.ts:2043-2045` and `community.ts:664`), so the per-unit settlement penalty is always 0 (M5).
5. **Default write** — `sell_spot` applies a late/outcome standing delta inline (`markets-tool-sell-spot.ts:881-901`) only when `enforceDelivery` is true; at the default `standard` opening that branch is disabled (Stage 3, H2), so spot sales do not move delivery standing there — only the reputation score moves via `recordBuyerSale`? Actually on the direct path `sell_spot` does not call `recordBuyerSale`, so a default spot sale moves **no** buyer standing at all. This is a parity gap between the two outlets.
6. **Observation** — `get_reputation` returns reputation graph and band; `get_market_standing` returns `counterpartyStanding`, `blacklistedBuyers`, `directSales`. The agent must combine both plus know the two multiplier formulas to predict settlement price; the matrix publishes neither standing nor applied multiplier.

## Source-derived defects

- **H1** — double reputation application and dropped compliance factor (Stage 4).
- **M4** — ranking uses raw `counterpartyStanding` at neutral 70 via `deriveBuyerTerms` (`logistics.ts:360-384`) while settlement uses `getBuyerStanding`; two standing authorities diverge.
- **M5** — `delivery_miss:<buyer>` has no writer; the advertised 8c/bu settlement-time penalty is dead even though the Night penalty is live.
- **M8** (new) — a default `sell_spot` sale does not call `recordBuyerSale`, so the spot outlet never builds buyer reputation; only `settle_elevator` does. The persona's repeated spot sales therefore cannot improve the standing that prices them.
- **L10** (observation) — `get_market_standing` does not publish the blended `score`/`priceMultiplier`/`termsMultiplier` actually used at settlement.

## Resolved since prior audit

- V30-01 (reputation-priced settlement live through the state-derived accessor) is implemented at `logistics.ts:1559-1599, 1788, 1811-1814`; **not fully resolved** because of the double application (H1).
- The named elevator-staff contact and the ranked elevator buyer resolve to one standing authority (`buyer-standing.ts#buyerStandingKey`, added in this wave).
- `REPUTATION_TRUSTED_MIN_SCORE = 85` is published and used by `reputationBand`.
