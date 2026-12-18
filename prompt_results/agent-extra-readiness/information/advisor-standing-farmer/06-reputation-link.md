# Stage 6 — Reputation link

**Question:** does the standing band feed a live price/trust effect analogous to `reputationPriceMultiplier`, or is it only a label?

**Verdict: SPLIT — counterparty reputation is a live settlement signal; the advisor/farm standing band is not connected to it.**

## Documented intent

- `lat.md/community-welfare.md#Counterparty reputation` (41–47): "Reputation adjusts prices and terms per counterparty and is earned through sale behavior"; `reputationPriceMultiplier` and `reputationTermsMultiplier` price trust; input-supplier, processor and regulator standing are all priced.
- `lat.md/finance.md:85`: `standingPriceFactor` widens option premium and raises futures maintenance floors from the persisted score; neutral 50, ±10%.
- `lat.md/engine-support.md:9,25`: advisories are read models, not settlement authorities.

## Source reality (source-verified)

- `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` (103–106) returns `0.95 + score/1000` → 1.0 at score 50, ±5% at extremes; `#reputationTermsMultiplier` (109) and `#reputationServiceFeeMultiplier` (119–121) are companion multipliers; `#reputationBand` (93–100) and `#reputationReport` (461–490) publish bands/scores.
- **Live callers of price multiplier:** `src/farmbench/engine/buyer-standing.ts` (119, 158, 203), `src/farmbench/engine/market-sale-paths.ts:631`; published parameter consumed by `src/farmbench/engine/elevator.ts` (896–977).
- **Live callers of service-fee multiplier:** `animal-care.ts:1662`, `market-input-quote.ts:81`, `input-market.ts:690`, `consultation.ts:467`, `livestock/call-vet.ts:49`.
- `src/farmbench/engine/advisories.ts#StandingBand` (10) has **no** reader in any reputation, sale, quote, credit or scheduler module. `get_standing` merely returns both `standing` and `reputation: reputationReport(state)` in one payload (`observe.ts:1432–1437`).

## Live-caller chain (including callers)

- Settlement: sale/quote → `buyer-standing.ts#...`/`market-sale-paths.ts#...` → `reputationPriceMultiplier` (`reputation.ts:103`) → `getReputationScore` (`reputation.ts:150`) → `state.reputation.counterparties` → priced payout. **This is live and correct.**
- Standing: `get_standing.invoke` (`observe.ts:1423`) → `standingRating` (`advisories.ts:38`) → payload label. **No chain to any price/term.**

## What works / what is broken

- Works: counterparty reputation genuinely changes money (priced writer/reader chain above), matching the docs.
- Broken/missing: the published standing band does not price anything; an agent cannot trade on it. The two trust concepts share a payload but not a mechanism.

## How to fix

If the band is meant to be a trust signal, map it into `buyer-standing.ts` alongside `reputationPriceMultiplier(score) × regulatorComplianceFactor` (line 203) so a poor band widens terms/price, and publish the resulting delta through `get_standing`. Otherwise explicitly document the band as informational and stop implying a price link in `get_standing`'s description.

See [F4](../findings-and-fixes.md#f4--low-standing-band-disconnected-from-the-live-reputationterms-system).
