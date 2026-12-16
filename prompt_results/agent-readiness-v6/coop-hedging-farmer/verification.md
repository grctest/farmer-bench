# Verification - co-op and price-hedging farmer

## Recorded inputs

Seed `21`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| Co-op economics `PATRONAGE_CASH_PCT`, `coopEquityValueCents`, `capitalCallCents` | `src/farmbench/engine/coop.ts` |
| Co-op Night settlement `settleDueCoopCapitalCalls`, `writeDownCoopFailure`, `patronageNight` | `src/farmbench/engine/coop-system.ts`; `src/farmbench/engine/finance/transfers-night.ts` |
| Forward pricing/settlement `FORWARD_PREMIUM_BPS`, `signForwardContract`, `settleDueForwardContracts`, `BUYER_DEFAULT_HAIRCUT_PCT`, `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` | `src/farmbench/engine/marketing-contracts.ts` |
| Options `optionPremiumCentsPerUnit`, `optionIntrinsicValueCents`, `optionTimeValueCents`, `shouldExerciseOption`, `settleOptionPosition` | `src/farmbench/engine/options.ts` |
| Futures `FUTURES_INITIAL_MARGIN_RATE`, `futuresSettlementEntries`, `depositFuturesMargin`, `FUTURES_MARGIN_CURE_DAYS` | `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts` |
| Negotiation `createNegotiationSession`, `seededReservationPriceCents`, `counterQuoteForRound`, `submitNegotiationOffer`, `negotiatedSalePriceWithinBand`, `negotiationAcceptedOffer` | `src/farmbench/engine/negotiation.ts:305,206,281,391,147,511` |
| Sale settlement | `src/farmbench/tools/registry/advanced-systems.ts:591` (quantity fallback `:681-685`) |
| Reputation `recordSaleReputation`, `recordDefaultReputation`, multipliers | `src/farmbench/engine/reputation.ts` |

## What the source establishes

- Every market institution in the persona has a registered tool, engine-derived pricing and once-keyed settlement.
- Negotiated sale settlement can fall back to a caller quantity (F21-03).

## What the source cannot establish

- Whether a hedging-and-co-op strategy beats a production strategy on a fixed seed.
- Realized patronage/hedge P&L, which depend on the seeded market.
