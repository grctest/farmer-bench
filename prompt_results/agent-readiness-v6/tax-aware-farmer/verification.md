# Verification — tax-aware farmer

## What was run

No application execution: no `bun test`, no check chain, no CLI command, no dispatcher probe, no live provider. **Runtime behavior is not re-probed.** Findings are **source-verified**; reference statements are **committed-artifact**/**historical**.

## Source-verified checks

| Check | Result | Citation |
|---|---|---|
| Registry uniqueness / visibility / schemas | Pass | `src/farmbench/tools/registry.ts:578,635,714,736,802` |
| Dispatcher validation, alias normalization, idempotency | Pass | `dispatcher.ts:832,1416-1438`; `tool-validation.ts:39`; `registry-types.ts:325` |
| Tax tool registrations (close/balance-sheet/cash-flow) | Pass (TAX-03 closed) | `tools/registry/finance-tax.ts:308,365,384` |
| Purchase basis recorded from buy_machine | Pass | `equipment-acquisition.ts:65`; `tools/registry/machinery.ts:1302` |
| Depreciation + asset gains Night callers | Pass | `financial-lifecycle.ts:393-394` |
| Land/asset disposal gains with markers | Pass (TAX-04 closed) | `tax.ts:729,748,912`; `assets.ts` memo prefixes `tax.ts:344` |
| Election keys ignored (no mutation) | Fail (TAX-01) | `tax.ts#validateTaxElection:153-208`; `finance-tax.ts:136` |
| Night audit deduction/basis check | Fail (TAX-02) | `finance/tax-audit-night.ts:55-60` |
| Tax counterfactual | Fail (TAX-05) | `lifecycle-drivers-environmental.ts:1589` |

## Symbol status

All section-4 named symbols for this prompt resolve in current source, including `financeToolEntries`, `financeTaxToolEntries`, `financeFilingsToolEntries`, `observeToolEntries`, `machineryToolEntries`, `structuresToolEntries`, `leasesToolEntries`, `inputsToolEntries`, `CALIBRATED_TAX`, `section179DeductionCents`, `bonusDepreciationPct`, `macrsLifeYears`, `prepaidInputCapCents`, `taxElectionState`, `recordedPurchaseBasisCents`, `stateDerivedTaxPosition`, `validateTaxElection`, `taxableIncome`, `estimatedTaxDue`, `cashBasisTaxableIncome`, `depreciationExpenseCents`, `expensingDeductionCents`, `depreciationScheduleCents`, `TAX_FILING_THRESHOLD_CENTS`, `underpaymentPenalty`, `postUnderpaymentPenalty`, `landSaleGainCents`, `postLandSaleGain`, `applyPropertyTax`, `parcelClosingCostsCents`, `parcelCapitalGainCents`, `createFinanceSystem`, `taxAuditNight`, `propertyTaxNight`, `settlementSweepsNight`, `advanceFinancialLifecycles`, `closePeriod`, `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents`, `cashFlowCents`, `buildFinancialReport`, `buildBalanceSheetReport`, `buildCashFlowReport`, `buildObservation`, `noticeEnablingTool`, `namedDeadlines`, `computeNav`, `assertStateInvariants`. No absent symbol recorded.

## Limitations

- Source-only analysis can establish the absence of a public election mutation; it cannot establish profitable tax timing over a season.
- Filesystem reads intermittently returned `Input/output error`; every cited line was re-read until clean. No claim rests on a failed read.
