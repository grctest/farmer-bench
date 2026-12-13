# Verification - contract and derivatives marketer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Registry/schema/dispatch path (`registry.ts`, `dispatcher.ts`,
  `tool-validation.ts`, `registry-types.ts`).
- Tools: `get_market_prices`, `manage_markets`, `get_market_standing`,
  `get_options`, `get_profit_levers`, `sign_marketing_contract`, `price_hta`,
  `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`,
  `appeal_contract_default`, `open_option`, `settle_option`,
  `record_marketing_plan`, `get_marketing_plan`, `submit_forecast`,
  `get_forecast_calibration`.
- Contract engine: `ForwardMarketingContract`, `signForwardContract`,
  `forwardOfferPriceCents`, `settleDueForwardContracts`, `settleDueCollections`,
  `FORWARD_TERM_BANDS`, `CONTRACT_FEE_BANDS`,
  `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, `contractRollOutcome`,
  `contractCancelOutcome`, `buyerDefaultKey`, `clearBuyerDefaultMarkers`,
  `appealEvidenceSatisfied`, `forceMajeureClaimStatus`.
- Options engine: `openOptionPosition`, `optionPremiumCentsPerUnit`,
  `optionMarginCents`, `optionIntrinsicValueCents`, `optionTimeValueCents`,
  `shouldExerciseOption`, `settleOptionPosition`.
- Night market/margin: `createMarketSystem`, `futuresSettlementEntries`,
  `markOptionsToMarket`, `postOptionMarginCalls`, `FUTURES_INITIAL_MARGIN_RATE`,
  `depositFuturesMargin`, `FUTURES_MARGIN_ENABLING_TOOL`,
  `FUTURES_MARGIN_CURE_DAYS`, `advanceMarketRhythmNight`.
- Plans/forecasts/sale parity: `createMarketingPlanRecord`,
  `evaluateMarketingPlan`, `createForecastSubmission`, `sellSpotLot`,
  `cropSaleRedirectFor`, `lienSaleGuard`.
- Observation/durability: `buildObservation`, `assertStateInvariants`,
  `computeNav`, `scoreFarmRun`.

## What was not verified

- No runtime probe, no 365-day run, no tests (batch rules forbid the full suite).
- `negotiation.ts` was not traced in depth (no negotiation finding is claimed).
- `options.ts` was read at its exported pricing/settlement functions, not in full.
- Persona profitability: **not established**.
- `lat check` was not run: batch rules forbid the full check chain and the
  `lat` binary is not installed here.

## Queries used

- grep `forwardOfferPriceCents|signForwardContract|settleDueForwardContracts|settleDueCollections|contractRollOutcome|contractCancelOutcome|buyerDefaultKey|clearBuyerDefaultMarkers|appealEvidenceSatisfied|FORWARD_TERM_BANDS|CONTRACT_FEE_BANDS|DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`
- grep `hedge`
- grep `depositFuturesMargin`
- reads: `marketing-contracts.ts:540-700,831-1030,1500-1680`,
  `advanced-systems.ts:200-265,845-1030,1142-1300,1310-1520,1656-1760`,
  `options.ts:35-210,260-330`, `market-system.ts:1197-1340,2090-2180`,
  `market-rhythm.ts:40-140`, `engine/market-rhythm.ts:195-245`,
  `markets.ts:425-640`, `buyer-standing.ts:113-190`.

## Evidence summary

| Claim | Class |
|---|---|
| Contract pricing clamped to engine bands | source-verified |
| Roll/cancel engine repriced, fee clamps | source-verified |
| Collections/defaults/appeals post once | source-verified |
| Option settlement once, caller marks ignored | source-verified |
| Futures margin cash-funded and floor-checked | source-verified |
| Hedge constraint unenforced (M35-R1) | source-verified |
| Roll delivery-day default (M35-R2) | source-verified |
| Report-day effects once per year | source-verified |
| Persona profitability | not established |
