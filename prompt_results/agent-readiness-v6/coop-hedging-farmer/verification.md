# Verification: co-op and price-hedging farmer

## What was verified

- Co-op postings have live Night callers: `settleDueCoopCapitalCalls` (`coop-system.ts:341`) and `writeDownCoopFailure` (`coop-system.ts:465`) in `lending-night.ts:129-132`; `patronageNight` (`transfers-night.ts:54`) in `finance-system.ts:181`.
- Patronage is once per year via `lastPatronageYearIndex` (`transfers-night.ts:66`) and a 50/50 cash/equity split (`coop.ts:14`).
- Forward contracts are engine-priced (`marketing-contracts.ts:135-148`, `395`) and settle in Night (`market-system.ts:435` -> `settleDueForwardContracts`, `marketing-contracts.ts:812`).
- Options settle at expiry through `financial-lifecycle.ts:86` <- `lifecycle-night.ts:39`; futures have a real margin-call deadline (`market-system.ts:1243-1257`) and `FUTURES_MARGIN_CURE_DAYS = 3`.
- Negotiation uses a seeded hidden reservation (`negotiation.ts:181`) and an engine-mark price band (`negotiation.ts:116`, enforced `advanced-systems.ts:625`).
- Reputation multipliers feed live prices and terms (`reputation.ts:109`, `115`; `buyer-standing.ts:83`, `131`).

## What was not verified

- No runtime probe: seed 42 / 365-day terminal state and full dispatcher acceptance are **not re-probed**.
- Economic viability (profit from hedging/co-op) is not established.
- Production agronomy was out of scope beyond producing a sellable lot.

## Search queries used

- `grep PATRONAGE_CASH_PCT|coopEquityValueCents|capitalCallCents|settleDueCoopCapitalCalls|writeDownCoopFailure|patronageNight`
- `grep FORWARD_PREMIUM_BPS|signForwardContract|settleDueForwardContracts|BUYER_DEFAULT_HAIRCUT_PCT|FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`
- `grep FUTURES_INITIAL_MARGIN_RATE|futuresSettlementEntries|depositFuturesMargin|FUTURES_MARGIN_CURE_DAYS|settleOptionPosition|shouldExerciseOption`
- `grep createNegotiationSession|seededReservationPriceCents|counterQuoteForRound|submitNegotiationOffer|negotiatedSalePriceWithinBand|reputationPriceMultiplier|reputationTermsMultiplier|recordSaleReputation|recordDefaultReputation`
- `grep advanceFinancialLifecycles|createMarketSystem`
- `grep marginCallDeadlineDay`
- `grep TOOL_ARG_KEYS_BY_NAME|availableToolsForState|validateToolArgs|normalizeToolArgKeys|invokeTool|providerVisibleTools|exportToolSchemas`

## Evidence summary

| Claim | Evidence class |
| --- | --- |
| Co-op/patronage settle once in Night | source-verified (`transfers-night.ts:66`, `lending-night.ts:129-132`) |
| Options/futures settle with margin enforcement | source-verified (`financial-lifecycle.ts:86`, `market-system.ts:1243-1257`) |
| Negotiation subject lot is caller-overridable | source-verified (`advanced-systems.ts:601`) |
| Sale quantity can come from caller input | source-verified (`advanced-systems.ts:606-609`) |
| Persona profitability | not established |

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime: not re-probed.
