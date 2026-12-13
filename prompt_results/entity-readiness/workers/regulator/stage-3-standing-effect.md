# Stage 3 - Standing and effect

Question: do `DEFAULT_REPUTATION_SCORE`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier` and `adjustReputation` change real price, terms or service fees from `regulator`'s persisted standing rather than a caller label?

## Verdict

Fully functional for the priced channel, with a small bounded magnitude. Regulator standing is persisted, banded, and consumed by every priced buyer through `regulatorComplianceFactor`. No tool accepts a caller score, band or multiplier.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Neutral default | `reputation.ts#DEFAULT_REPUTATION_SCORE` = 50 (line 71) | source-verified | Pass |
| Bounds | `reputation.ts#REPUTATION_MIN_SCORE` 0 / `#REPUTATION_MAX_SCORE` 100 (lines 83-85); `clampScore` lines 544-550 | source-verified | Pass |
| Banding | `reputation.ts#reputationBand` (85 trusted / 65 good / 35 neutral / 15 watch / else blacklisted), `#REPUTATION_TRUSTED_MIN_SCORE` = 85 | source-verified | Pass |
| Price multiplier | `reputation.ts#reputationPriceMultiplier` = `0.95 + score/1000` (0.95..1.05, 1.0 at 50) | source-verified | Pass |
| Terms multiplier | `reputation.ts#reputationTermsMultiplier` = `0.9 + score/500` (0.9..1.1, 1.0 at 50) | source-verified | Pass |
| Service-fee mirror | `reputation.ts#reputationServiceFeeMultiplier` = `2 - price` (used by input market) | source-verified | Pass |
| Writer | `reputation.ts#adjustReputation` (lines 208-261) clamped, deterministic, no wall clock | source-verified | Pass |
| Regulator priced into buyer terms | `buyer-standing.ts#regulatorComplianceFactor` (lines 86-95) with `#REGULATOR_COMPLIANCE_WEIGHT` = 0.25; applied to `priceMultiplier`/`termsMultiplier` in `#getBuyerStanding` (lines 123-148) | source-verified | Pass |
| Neutrality at 50 | `regulatorComplianceFactor` = `1 + (1 - 1) * 0.25` = 1 exactly; `getBuyerStanding` multiplies by 1 | source-verified | Pass |
| Caller cannot supply standing | `getBuyerStanding` takes only `(state, buyerId)`; no tool argument reaches the score | source-verified | Pass |
| NAV treatment | `reputation.ts` header line 7: "Nothing here is valued into NAV; it only changes prices, terms and access." No regulator bucket in `scoring.ts#environmentalQualityBreakdown` | source-verified | Intended |

## Trace

`adjustReputation` reads the current record via `getCounterpartyReputation`, rounds and clamps the delta into 0..100, and rewrites `counterparties[key]` with updated `score`, `defaults`, `violations`, `lastUpdateYearIndex`, `lastUpdateDay` and `lastReason`. `getBuyerStanding` resolves the buyer's own key, blends reputation with delivery standing, then multiplies both published multipliers by `regulatorComplianceFactor(state)`, which converts the regulator score through `reputationPriceMultiplier` and shrinks its deviation from 1 by the 0.25 weight. At score 0 the factor is `1 + (0.95 - 1) * 0.25` = 0.9875; at score 100 it is 1.0125. The same factor reaches both price and terms, and `buyerStandingBlock` reads the buyer's own blended band, not the regulator score, so regulator standing can never blacklist a buyer.

The effect is real but bounded: ±1.25% on every priced sale. That is a materiality question, not a correctness gap; it cannot be settled from source alone.

## Findings

None at this stage beyond the materiality caveat recorded in stage 8.
