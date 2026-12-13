# Verification - crop insurance policy

Source-only audit; runtime **not re-probed**. No test suite, check chain,
dispatcher probe or live provider was run, per the batch rules.

## Fixed inputs

| Item | Value |
| --- | --- |
| Seed | `audit-ci-1` (framing only; no run) |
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

- `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`, `#policyDeadlineDay`, `#indemnityCents`, `#indemnityCentsFromPolicy`, `#preventedPlantingCents`, `#preventedPlantingCentsForCrop`, `#aphYieldFromHistory`, `#cropClaimReadiness`, `#coverageVoidForFilings`, `#settleDuePreventedPlanting`, `#insuranceSubsidyCents`
- `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES`, `#RMA_CROP_PROFILES`, `#rmaProducerPremiumCentsPerAcre`, `#rmaPreventedPlantingFactor`, `#rmaHarvestPriceCentsPerBu`
- `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`, `#insuranceSettlementNight`
- `src/farmbench/engine/finance/obligations-night.ts` (premium obligation rows)
- `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY`, `#COVENANT_THRESHOLDS`, `#checkLenderCovenants`, `#lienSaleGuard`
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier`, `#recordDefaultReputation`
- `src/farmbench/tools/registry/insurance.ts#enroll_insurance`, `#report_crop_loss`, `#claim_prevented_planting`, `#appeal_insurance_denial`
- `src/farmbench/tools/registry/observe.ts#get_insurance_status`; `src/farmbench/engine/observe-alerts.ts` (RMA deadline rows)
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts`

## Limitations

No runtime execution; economics not established; 365-day repeatability
unverified. The prompt's 15/137/200 deadline literal is stale relative to
`RMA_DEADLINES` (74/196/227/344), which the source treats as authoritative.
