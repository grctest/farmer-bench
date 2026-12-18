# Stage 6 - Settlement and solvency

Follow the money after the claim: premium billing and indemnity settlement
(`insuranceBillingNight`, `insuranceSettlementNight`), prevented-planting and non-crop
premium sweeps, appeal payments, grant receivables (`grantReceiptsNight`), rent/payroll/tax
(`leaseRentNight`, `payrollPenaltyNight`, `taxAuditNight`), the FSA readout
(`get_fsa_payment`), terminal liquidation (`liquidationPriority`, `debtDischarge`,
`terminalSettlementPayout`) and the bankruptcy gate (`bankruptcyReason`).

Header: seed `--seed 1` (probe convention), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed** (source-only audit).

## Trace

| Step | Source symbol and behavior | Persisted state/invariant | Ledger/NAV |
|---|---|---|---|
| Premium billing | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight:63-135`, fifth in the Night composer (`finance-system.ts:162`). Bills each policy once on its `premiumDueDay` while its coverage year is current, guarded by `premiumBilledYearIndex`. | `premiumBilledYearIndex`; `assertInsuranceState` bounds it. | `insuranceSubsidyCents(premiumCents, subsidyPct)` posted: debit `insurance`, credit `cash`. |
| Non-crop premium | `non-crop-insurance.ts#settleDueNonCropPremiums:762-859` via `settlementSweepsNight` (`lending-night.ts:114`). Posts on the renewal day only while active; records a lapse marker and notice otherwise. | `noncrop_premium_paid:<policy>:<year>`, `noncrop_lapsed:<policy>:<year>`. | Debit `insurance`, credit `cash` (claim-uplifted premium). |
| Prevented-planting settlement | `insurance-engine.ts#settleDuePreventedPlanting:654-800` via `settlementSweepsNight` (`lending-night.ts:113`). Pays same-day items, re-checks unplanted acres and persisted claim acres, drops duplicates with `PREVENTED_PLANTING_DUPLICATE`, stamps `pp_paid:`. | Scheduled item + `pp_acres:`/`pp_paid:` funds. | Debit `cash`, credit `other_income`. |
| Crop indemnity | `insurance-night.ts#insuranceSettlementNight:178-455`, seventh in the composer (after payroll). Only on day 365. Skips other coverage years and already-settled policies; computes planted acres and yield; zero-planted branch; 5% fraud branch with 25%-premium fine; cancelled branch; indemnity; coverage-void branch; claim-readiness branch with denial notice; shared disaster-recovery room; payout. | `settledYear`/`settledCents`; denial notices; `assertInsuranceState` requires a paid claim to be noticed, documented and year-matched. | Debit `cash`, credit `other_income`. |
| Appeal payment | `insurance.ts:1052-1068` posts immediately on an accepted appeal. | `INSURANCE_APPEAL_GRANTED` notice. | Debit `cash`, credit `other_income`. |
| Grant receivables | `transfers-night.ts#grantReceiptsNight:260-326`. Settles due `grant_payment` scheduled items once per id/year. | `settlement:grant:<id>:<year>` once key; removes the item. | Debit `cash`, credit `receivables`. |
| Lease rent | `obligations-night.ts#leaseRentNight:393-501` on days 1/215: covered part to `rent`/`cash`, shortfall to `accounts_payable` via `postUncoveredObligation`, landlord standing −4 once, seeds `paymentFailureCandidate`. | `settlement:lease-rent:` and `settlement:uncovered:` once keys; `uncovered_obligation:` markers. | Debit `rent`, credit `cash` / credit `accounts_payable`. |
| FSA payment | `programs.ts#postFsaArcPlc:1515-1745` on day 215: rechecks eligibility, spot check, document closure, computes ARC/PLC, applies sequestration, posts once behind `fsa_paid:` and `fsa-arc-plc-payment:` keys. Read side `src/farmbench/engine/fsa.ts#fsaPaymentReadout` shares the same evidence and withholds on the same failures. | `fsa_paid:<year>:<crop>` and ledger once key; `ACREAGE_SPOT_CHECK_FAILED` notice. | Debit `cash`, credit `gov_payments`. |
| Insolvency readout | `fsa.ts#liquidationPriority:212-224` (cash, equipment, land, livestock, inventory, else 99), `#debtDischarge:227-242`, `#insolvencyRecovery:257-286`; exposed by `get_insolvency_status` (`finance.ts:1785-1819`). | Read-only. | No posting. |
| Terminal settlement | `scoring.ts#terminalSettlementPayout:1702-1759` builds `forcedLiquidationBreakdown`, runs `insolvencyRecovery`, subtracts deferred-sale clawback and accrued liabilities, and gates on the 14-day liquidation window. | Read-only; `insolvencyRecovery` never counts an asset twice and remaining debt never goes negative. | Payout basis for season settlement (`season/attempt.ts#terminalSettlementPosting` posts only on the forced basis). |
| Bankruptcy gate | `scoring.ts#bankruptcyReason:1788-1806` is shared by the dispatcher (`dispatcher.ts:1285-1295`), `availableTools` (`:1719-1726`) and scoring. `invoke-guards.ts#isTerminatedCallBlocked` blocks mutations, keeps reads and `reflect`. | `finance.defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `negativeCashDays`. | Mutations stop; reads keep working. |

## Night-order facts (source-verified)

`createFinanceSystem` (`finance-system.ts:130-196`) fixes the order. Insurance billing runs
before settlement; settlement runs before prevented-planting/non-crop sweeps, grant
receipts and the covenant/insolvency tail. Consequences:

- A prevented-planting payment and a crop indemnity can both settle in the same Night for
  the same policy and the same event (F16-05); the indemnity's shared-recovery check
  (`disasterRecoveryRoomCents`) counts aid filings and settled policies but never
  prevented-planting payments.
- The covenant/insolvency pass observes the complete Night, as documented.
- The tax audit runs before patronage on ordinary nights and after it on day 365.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Premium is billed once per policy-year | `insuranceBillingNight:74-86`, `premiumBilledYearIndex` | source-verified |
| Indemnity is paid once per policy | `settledYear` guard `insurance-night.ts:194-200`, `:418-444` | source-verified |
| Indemnity is paid once per *farm event across policies* | contradicted: no cross-policy key; each policy in `updatedPolicies` settles separately (`:192-444`) | source-verified contradiction |
| Coverage is voided by a late/missing sales-closing compliance filing | `insurance-engine.ts#coverageVoidForFilings:1181-1200`; `insurance-night.ts:326-358` | source-verified |
| Grant receivables settle once and clear | `grantReceiptsNight:279-323` | source-verified |
| Lease rent is once-keyed per installment and shortfalls become payables | `leaseRentNight:415-497`; `uncoveredObligationOnceKey:333-338` | source-verified |
| FSA readout and settlement share eligibility and spot-check authorities | `fsa.ts#fsaPaymentReadout`; `programs.ts#postFsaArcPlc`; `programs.ts#fsaEligibilityForState`, `#acreageSpotCheck` | source-verified |
| Bankruptcy blocks mutations but keeps reads and `reflect` | `invoke-guards.ts:17-24`; `dispatcher.ts:1285-1295`, `:1719-1726` | source-verified |
| Terminal settlement cannot count an asset twice | `fsa.ts#insolvencyRecovery`; `scoring.ts#terminalSettlementPayout` | source-verified |
| A full-year Night sequence settles without harness faults | not run | not re-probed |

## Findings

- **F16-04** (Critical): settlement pays every same-crop policy independently.
- **F16-05** (Critical): prevented-planting settlement is not reconciled with the crop indemnity or the event recovery cap.
- **F16-07** (High): coverage-void settlement trap.
- **F16-08** (High): the appeal payment path exists but is unreachable in a one-year attempt.
- **F16-10** (Medium): fraud labelling on legitimate total-loss/prevented-planting years.
- **F16-13** (Low): second subsidy at billing.

## Stage verdict

**Partially functional.** The Night pipeline is real, ordered, once-keyed and
invariant-checked, and the bankruptcy gate stops mutation safely. The settlement logic is
where the central defects concentrate: independent per-policy indemnities, an unreconciled
prevented-planting payout, and a coverage-void gate that can silently zero a valid
indemnity.
