# Verification - contract derivatives marketer

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `ForwardMarketingContract`, `signForwardContract`, `forwardOfferPriceCents`, `settleDueForwardContracts`, `settleDueCollections`, `FORWARD_TERM_BANDS`, `CONTRACT_FEE_BANDS`, `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, `contractRollOutcome`, `contractCancelOutcome`, `buyerDefaultKey`, `clearBuyerDefaultMarkers`, `appealEvidenceSatisfied`, `openOptionPosition`, `optionPremiumCentsPerUnit`, `optionMarginCents`, `optionIntrinsicValueCents`, `optionTimeValueCents`, `shouldExerciseOption`, `settleOptionPosition`, `createNegotiationSession`, `submitNegotiationOffer`, `createMarketSystem`, `futuresSettlementEntries`, `markOptionsToMarket`, `postOptionMarginCalls`, `FUTURES_INITIAL_MARGIN_RATE`, `advanceMarketRhythmNight`, `createMarketingPlanRecord`, `evaluateMarketingPlan`, `createForecastSubmission`, `sellSpotLot`, `cropSaleRedirectFor`, `lienSaleGuard`.
- Confirmed no writer of `buyerDefaultKey` and no hedge/physical check in options.ts.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -rn "buyerDefaultKey" src/farmbench --include='*.ts'
grep -n "hedge\|physical" src/farmbench/engine/options.ts
```
