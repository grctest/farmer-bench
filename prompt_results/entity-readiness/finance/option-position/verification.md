# Verification - option position

Source-only audit; runtime **not re-probed**. No test suite, check chain,
dispatcher probe or live provider was run, per the batch rules.

## Fixed inputs

| Item | Value |
| --- | --- |
| Seed | `audit-op-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line) |
| Horizon | 365 days |

## Method

Read the relevant non-test `lat.md/` documents plus root `README.md` and
`CHANGELOG.md`; re-derived status from current source along registry ->
availability -> handler -> engine -> Night -> observation -> ledger/NAV ->
invariants. Claims are labelled source-verified / committed-artifact /
runtime-probed / historical; none is runtime-probed.

## Files and symbols read

- `src/farmbench/engine/options.ts#optionCatalogPremiumCentsPerUnit`, `#quoteOptionPremiumCents`, `#standingPriceFactor`, `#optionPremiumCentsPerUnit`, `#optionPremiumTotalCents`, `#optionMarginCents`, `#optionContractExpirySeries`, `#openOptionPosition`, `#optionIntrinsicValueCents`, `#optionTimeValueCents`, `#optionMarkValueCents`, `#OPTION_MAINTENANCE_MARGIN_RATE`, `#optionMaintenanceMarginPct`, `#optionNightMark`, `#optionInTheMoney`, `#shouldExerciseOption`, `#settleOptionPosition`, `#optionExpired`, `#optionSettlementCashFlowCents`, `#optionMarginCallCents`
- `src/farmbench/engine/market-system.ts#markOptionsToMarket`, `#postOptionMarginCalls`, `#nightlyPositionMarks`, `#marketPrice`
- `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (option expiry)
- `src/farmbench/tools/registry/advanced-systems.ts#open_option`, `#settle_option`, `#get_options`
- `src/farmbench/engine/observe-views.ts` (option projection)
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier`, `#recordDefaultReputation`
- `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY`, `#COVENANT_THRESHOLDS`, `#lienSaleGuard`
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#assembleNav`, `#computeNav`, `#NAV_BUCKET_PRODUCERS`, `#futuresMarginAssetCents`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts`

## Limitations

No runtime execution; NAV-omission impact is source-derived; economics not
established; 365-day repeatability unverified.
