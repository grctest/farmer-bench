# Stage 7 — Settlement and profit

**Verdict: Partially functional** (mechanically settles, economically not
demonstrated).

The Night composer runs a fixed, documented order and the ledger is balanced by
construction. Land rent, machinery lease, property tax, upkeep, insurance and
lending all have live postings, and NAV reconciles to named buckets. But the
rent leg is bypassable (LAND-01), property tax misses mid-year purchases
(LAND-03), and no fixed-seed expansion run was executed to reconcile a full
season. The committed reference year is unprofitable on all three published
seeds with zero harvested crop lots, so the economic result for this persona is
not demonstrated.

## Evidence matrix

| Settlement leg | Night caller | Engine authority | Once/idempotency | Ledger accounts | NAV read | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Lease rent installments | `src/farmbench/engine/finance-system.ts#createFinanceSystem` → `leaseRentNight` (day 1/215) | `payableLeaseInstallmentCents`, `leaseRentDueToday` | `settlement:lease-rent:<lease>:<year>:<day>`; uncovered key per lease/day/year | `rent` / `cash`; shortfall to `accounts_payable` | `contractedLeaseRentCents` (excludes terminated) | source-verified |
| Crop-share / flex settlement | `settlementSweepsNight` → `settleDueCropShare` | `cropShareLotPriceCents`, `cropShareSettlement`, `leaseStructureSettlement` | scheduled item removed on settle; reservation released | crop sale to `crop_sales`, landlord split to `rent`/`cash` | inventory plus cash | source-verified |
| Lease renewal | `renewLeasesOnNoticeDay` (day 185) | `leaseRenewalTerms`, `missedNoticeRecurrenceDay` | year-scoped notice markers consumed | none directly | rent liability | source-verified |
| Term-loan service and default | `interestAccrualNight` → `accrueTermLoanInterest`, `serviceDueTermLoans` | `recordLoanDefaultConsequences`, `termLoanDefaultSettled` | `term_loan_default_settled:<loanId>` | `interest` / `term_loan`; repayment debits `term_loan`/`cash` | `termLoanDebt` excludes land mortgages (already in obligations) | source-verified |
| Property tax | `propertyTaxNight` → `applyPropertyTax` (day 1 accrual, day 31/214 installments) | `propertyTaxLiabilityCents` | `propertyTaxAccrualYearIndex`, `propertyTaxInstallmentsPaid` | `taxes` / `taxes_payable`; `taxes_payable` / `cash` | obligations include `taxes_payable` | source-verified |
| Upkeep reserve + deferred accrual | `upkeepReserveNight` | `upkeepReserve`, `applyUpkeepDeferredAccrual`, `postUpkeepTimeWeightedAccrual` | ledger postings | `repairs` / `cash` | machinery/structure condition buckets | source-verified |
| Insurance premium | `insuranceBillingNight` | `insuranceSubsidyCents`; `premiumBilledYearIndex` stamp | one bill per policy-year | premium / cash | obligation wall | source-verified |
| Lending tail and failure | `covenantsNight` | `checkLenderCovenants`, `rolloverOperatingLine`, `applyOverdraftDistress`, `src/farmbench/engine/scoring.ts#bankruptcyReason` | covenant markers year-scoped | waiver fee `professional_fees`/`cash` | `mandatoryPaymentFailure`, `negativeCashDays`, `insolventDays` | source-verified |
| Terminal score | season `executeAttempt` / `scoreFarmRun` | `scoreFarmRun`, `terminalSettlementPayout`, `forcedLiquidationBreakdown` | `terminalSettlementPosting` only on the forced basis | forced-basis payout entries | both bases returned | source-verified |

## Fixed Night order (hash order)

From `src/farmbench/engine/finance-system.ts#createFinanceSystem`:
`communityComplaintsNight → financialLifecyclesNight → structuresWearNight →
insuranceBillingNight → payrollPenaltyNight → insuranceSettlementNight →
[taxAuditNight unless day 365] → leaseRentNight → patronageNight →
[taxAuditNight on day 365] → theftNight → grantReceiptsNight →
inspectionLotteryNight → disposalCompoundingNight → crpRentalNight →
machineryLeaseNight → propertyTaxNight → upkeepReserveNight → statusNoticesNight →
interestAccrualNight → settlementSweepsNight → advanceConsultationNight →
advanceAdviceNight → advanceManureStorageNight → advanceMarketRhythmNight →
inventoryCarryChargeNight → settleStripTrialsNight → covenantsNight`.

The order is deliberate: the lending tail observes the complete Night, and the
failure candidate is finalized only there. The rent pass runs before interest
accrual, so a rent shortfall can leave cash negative that night; the operating
line is swept inside `interestAccrualNight` afterwards.

## Reconciliation identity (source-derived)

`src/farmbench/engine/scoring.ts#computeNav` folds:

```
total = cash + inventory + machinery + structures + livestock + apiary
      + weanedHeadPremium + growingCrops + perennialStands + land
      + receivables + prepaidExpenses + coopEquity + automationAssets
      + sensors + waterRights + margin + ecosystemCredits
      + environmentalQuality + certificationNav
      - debt - obligations
```

with `landEnterpriseReceivable` and `leaseRentLiability` published as memo
buckets only (already realised in cash / already in obligations). A land
mortgage is excluded from `termLoanDebt` because it is already inside
`obligations`, so the same debt is not subtracted twice. A pledged stored lot
keeps its inventory NAV unchanged; its collateral value only raises operating
line headroom at the 60 % advance rate.

A full 365-day expansion reconciliation (cash, debt, receivables, land,
machinery, water, automation, NAV) would require a fixed-seed dispatcher run,
which was not authorized. The identity above is verified statically; the
numbers are not.

## Bankruptcy, covenant and recovery paths

`bankruptcyReason` returns the first of: `loan_default` (a persisted
`defaultedLoanId`), `payment_failure_cascade` (a mandatory payment failure),
`insolvent` (three negative-NAV days), or `persistent_negative_cash` (five days
below −200,000 cents with debt at the line). A missed mandatory lease rent or
property-tax installment seeds the payment-failure candidate; a matured term
loan that cannot be serviced records a loan default; a covenant breach prices a
waiver fee and rate step-up, then a cure window, then a covenant default that
downgrades the rating and reputation. `get_insolvency_status` publishes the
terminal reason and forced-basis liquidation order. In the normal path a rent or
tax shortfall is recoverable by drawing the line or selling assets before the
counters trip, but there is no dedicated cure tool that pays a skipped lease
installment retroactively.

## Repeatability

A second lease or acquisition cycle is structurally possible: `nextLeaseSequenceId`
allocates above the highest suffix, `nextFieldId` allocates above live and
referenced ids, and identity gates reject duplicates rather than overwriting.
The catalog universe limits it to five acquirable parcels, so at most a second
and third cycle exist before the catalog is exhausted. After a lease is
terminated, however, the parcel is stuck (`ALREADY_HELD` everywhere), which
blocks a repeat cycle on that parcel (LAND-02).

## Defects

- **LAND-01 (High)** and **LAND-02 (High)** are the material settlement/profit
  defects; **LAND-03 (Medium)** is the tax-clock defect. See
  [findings-and-fixes.md](findings-and-fixes.md).
- No double-counted annual land-enterprise payment was found: the payment posts
  once through cash and the NAV bucket is memo-only.

## Economic result

**Not demonstrated (leans not viable).** The committed reference year
(`docs/reference/scripted-year-baseline.json`, seeds 1–3) is unprofitable on
every seed with zero harvested crop lots. For this persona, owning land in the
first year is arithmetically negative: the purchase is NAV-neutral at closing
(the land is marked at the cash paid plus closing, and the mortgage is an
obligation), but 6.25 % mortgage interest capitalizes on ~80 % LTV (≈5 % of the
purchase price per year) while the 3 % annual revaluation only starts at
`yearIndex` 1, and a resale adds 2 % closing. Leasing is cheaper per acre, but
its rent is currently optional, so any positive margin measured through
leasing would be measuring the rent bypass rather than the economy. No seed
establishes persona profitability.

## Limits

No runtime probe, no executed season. This stage proves the posting identities
and the defect paths from source; it does not prove a terminal NAV.
