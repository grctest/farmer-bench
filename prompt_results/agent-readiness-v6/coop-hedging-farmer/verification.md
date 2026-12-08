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

## Enhancement pass

Re-verified against current source:

- C-01 (Medium): `settle_negotiated_sale` still derives the subject lot from
  caller `lotId` before `session.subjectId` and prices the band off that lot
  (`advanced-systems.ts:601-635`). Confirmed.
- C-02 (Low): quantity still falls back to caller input when the accepted offer
  has none (`advanced-systems.ts:606-609`). Confirmed.
- C-03 (Low): the four prompt-named docs are still absent from `lat.md/`;
  archived copies exist in `latest_plans/archive/`. Confirmed.

Corrected: none. Invalidated: none. New: none.

Not re-verified: runtime settlement, Night callers, 365-day economics, terminal
NAV. No `bun test`, harness, provider or lat CLI was run.

Queries used: direct reads of `tools/registry/advanced-systems.ts:540-700`;
globs `lat.md/*.md`, `lat.md/**/agent-readiness.md`,
`lat.md/**/remediation-state.md`, `lat.md/**/navigation.md`,
`latest_plans/archive/**/*agent-readiness*`, `latest_plans/**/*remediation*`.

Evidence classes: all enhancement claims source-verified; no committed-artifact,
runtime-probed or historical claim added. Setup unchanged: seed 42,
`realism_v1`, "standard diversified farm", 365 days (runtime not re-probed).
