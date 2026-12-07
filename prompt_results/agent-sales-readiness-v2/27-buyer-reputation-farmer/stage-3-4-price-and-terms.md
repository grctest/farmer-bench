# Stages 3–4: price and terms effects

## Stage 3 — Price effect

**Verdict: functional.**

- `reputationPriceMultiplier(score) = round((0.95 + score/1000)*1000)/1000` (`reputation.ts:109-112`): neutral 50 → 1.0, extremes → 0.95..1.05.
- `counterpartySalePriceCents(state, counterpartyId, crop, expectedUnit?)` (`market-system.ts:1321-1342`) takes the engine market price, applies `getBuyerStanding(...).priceMultiplier`, and floors at 1 cent. The base price is never caller-supplied.
- Live sale caller: `sell_spot` resolves `quote = counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCropId)` and uses it as the price (`markets-tool-sell-spot.ts:266-275`).
- `getBuyerStanding` blends reputation with delivery standing and a regulator compliance factor (`buyer-standing.ts:100-145`), so reputation reaches the paid price through a bounded multiplier.

The effect is small (≤±5% from reputation, further scaled by compliance) but real.

## Stage 4 — Terms effect

**Verdict: functional.**

`reputationTermsMultiplier(score) = round((0.9 + score/500)*1000)/1000` (`reputation.ts:115-117`). Live consumers:

| Consumer | Source | Effect |
|---|---|---|
| `getBuyerStanding.termsMultiplier` | `buyer-standing.ts:133-135` | published to the agent and used by outlets |
| Elevator settlement terms | `elevator.ts:1352` | `round(price × termsMultiplier(score))` |
| Credit pricing | `credit.ts:779` | `(2 − termsMultiplier)` fee factor |
| Consultation fees | `consultation.ts:535` | vet/service terms |
| Lending Night | `lending-night.ts:86` | lender terms |

So a better score buys measurably better terms, not just a label.
