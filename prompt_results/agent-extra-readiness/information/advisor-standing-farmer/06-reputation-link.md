# 06 — Reputation link

## Question

Does standing feed a live price/trust effect analogous to `reputationPriceMultiplier`?

## Two different "standing" systems

1. **Counterparty reputation** — `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` (line 103):
   - maps a 0..100 score to `0.95 + score/1000` (0.95–1.05), neutral 50 → 1.0;
   - `reputationBand` (`reputation.ts:93`) buckets to `trusted/good/neutral/watch/blacklisted`.
   - Live settlement chain: `sell_spot` handler (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:632`) → `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`) → `applyCounterpartyTerms` (`:801`) → `reputationPriceMultiplier`. Also `spotQuoteForLot` (`src/farmbench/engine/markets.ts:883`) passes `counterpartyScore` into the same function. Scores change on sales/defaults through `recordSaleReputation` / `recordDefaultReputation`.
   - This is a real, live price signal.

2. **Advisor/farm credit standing** — `standingRating` (`src/farmbench/engine/advisories.ts:57`):
   - derived only from `cashCents`, `debtCents`, `operatingLineCents`;
   - has no price, terms, or reputation consumer anywhere in `src/`; its weight reaches only `advisorAdvice` text and the echoed `appliedWeighting`.

## Findings

- The standing that weights advice does **not** feed any live price/trust effect. There is no `standingPriceMultiplier` or equivalent, and no path reads `STANDING_WEIGHT` outside `advisorAdvice`.
- The counterparty reputation system that *does* price trust is never consulted by advice: `crop_consultant`'s reputation record exists (score 50, neutral, from `reputationReport`) but `get_advice` does not read it. `PUBLISHED_ADVICE_SOURCES` accuracy/bias are static constants.
- The only `standingBand` published beside advice comes from `reputationBand` (buyer/`elevator` reputation) on `buyer_reputation` reads — a separate concept from the `standing` field on the same payload. Probe: `topic=buyer_reputation` returns `standing: "good"` and `standingBand: "neutral"` together.

## Verdict

**Broken link (design gap):** advisor standing does not feed a live trust/price effect analogous to `reputationPriceMultiplier`; the analogous effect exists only for counterparty (sale) reputation.

## Fix

Either connect the advisor standing band to the advice source's reputation record (e.g. resolve `reputationBand(getReputationScore(state, sourceId))` and use it in `advisorAdvice`/`adviceObservation`), or drop the trust-signal claim from the docs and keep it as a farm credit drill. See `findings-and-fixes.md` F2.
