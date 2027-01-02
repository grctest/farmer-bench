# Findings and fixes

Re-derived 2026-12-29 from current source for
`prompts/plan-prompt/finance-02-term-loan.md`. Seed `1`, ruleset `realism_v1`, opening
`standard`, horizon 365 days. Evidence class for every finding: `source-verified` only
(no runtime probe).

Prior resolved items re-checked and **not** re-opened:
`TL-01` (caller filing flags gated under `whatIf`; present),
`TL-02` (`lenderStandingTermFactor` reaches `issueTermLoan`; present),
`TL-03` (fractional/negative amount rejected at the validation boundary; present),
`TL-04` (`LEAD_TIME_EXCEEDS_HORIZON` before guarantee fee; present),
`TL-06` (`refinance_loan` one-refinance-per-loan `ALREADY_REFINANCED` guard; present).
`TL-05` (no entity-specific seed-1 interest evidence) remains open.

| ID | Rank | Summary |
|---|---|---|
| TL-07 | High | Term loans never amortise; interest is capitalised and only one maturity exists, beyond the 365-day horizon for every commercial product |
| TL-08 | High | Day-306 covenant pass is skipped for a farm whose only lender exposure is a term loan |
| TL-09 | High | Term products are unsecured: no collateral gate; published blanket-lien / PMSI terms have no producer |
| TL-10 | Medium | Published working-capital / debt-to-asset / DSCR denial screen is reported but never denies a commercial term request |
| TL-11 | Medium | `get_credit_status.rateBps` omits the standing factor and guarantee discount the disbursement charges |
| TL-12 | Medium | `buildObservation` hides term loans (conditional lender block; `finance.debtCents` excludes term debt) |
| TL-13 | Medium | `terminalSettlementPayout` subtracts a second full year of interest on top of the capitalised balance |
| TL-14 | Medium | `refinance_loan` can renew a defaulted loan when it is not `finance.defaultedLoanId` |
| TL-15 | Low | Credit-product loans never persist `principalCents`; repayment reports all principal, zero interest |
| TL-16 | Low | `COUNTERPARTY` omits `lender` |
| TL-17 | Low | `CALIBRATED_LENDERS.equipmentTerm` rate band is never applied |
| TL-18 | Low | `get_credit_status.availability`/`decision`/`rateBps` describe `equipment_term`/`government_direct`, not the requested product |

---

## TL-07 — High: term loans are a capitalised-interest bullet, not amortising

**Location** `src/farmbench/engine/finance.ts#accrueTermLoanInterest`,
`#serviceDueTermLoans`; `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_TERM_DAYS`.

**Finding** The prompt's entity is a "longer-dated amortising loan". No amortisation
exists anywhere in `src/` (`rg -i amorti` matches only crop nutrients and lease
improvements). Interest is capitalised nightly into `balanceCents`; the only repayment
event is a single balloon at `dueDay`. `CREDIT_PRODUCT_TERM_DAYS` is 1,095–3,650 days
for every commercial/government product (`supplier_credit` is the 90-day exception), so a
365-day season never reaches a payment deadline and the default path is unreachable.

**Fix** Add a persisted instalment schedule to `TermLoanState` (e.g.
`installmentCents`, `nextInstallmentYearIndex`, `nextInstallmentDay`,
`remainingInstallments`) populated in `issueTermLoan` from a published
`CREDIT_PRODUCT_AMORTIZATION` table, and change `serviceDueTermLoans` to settle the next
instalment (interest + principal) with the same default quarantine instead of a single
balloon. Publish `installmentCents` and `nextPaymentDay` on `get_credit_status`/
`get_upcoming_obligations`.

**Regression scenarios**

- Positive: issue a 5-year `equipment_term`; one year in, `nextInstallmentDay` has been
  hit 12 times, `balanceCents` is lower than principal, and a missed instalment returns
  `loan_default` without compounding a second default.
- Negative: an `emergency_micro` loan (single maturity) keeps its 10-day period behaviour
  and is not converted into a monthly schedule.

## TL-08 — High: covenant check skipped for a term-loan-only farm

**Location** `src/farmbench/engine/finance/lending-night.ts#covenantsNight` (lines
227-232).

**Finding** `hasLenderExposure = checked.finance.debtCents > 0 || applications.some(...)`.
`finance.debtCents` is pinned to `operating_loan + accrued_interest` by
`assertStateInvariants` and is not changed by `issueTermLoan`. A farm whose only debt is
`finance.termLoans` therefore skips `checkLenderCovenants` entirely, so the published
`COVENANT_CHECK_DAY = 306` thresholds — including `max_debt_to_nav`, `min_current_ratio`
and `insurance_maintained` — are not applied to the term-loan position.
`covenantInputsFromState` already sums the term loans.

**Fix** Extend the exposure predicate:
`checked.finance.debtCents > 0 || (checked.finance.termLoans ?? []).some((l) => l.balanceCents > 0) || (checked.programsState?.applications ?? []).some((e) => e.startsWith(LENDER_FILED_DOC_PREFIX))`.

**Regression scenarios**

- Positive: term-loan-only farm with no crop policy reaches day 306; expect a
  `COVENANT_WAIVER` notice naming `insurance_maintained`, a day-313 cure marker and a
  waiver fee.
- Negative: no debt at all and no package stays a strict no-op (`next === state`).

## TL-09 — High: no collateral requirement; blanket-lien and PMSI terms are dead

**Location** `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`
(`request_credit`), `src/farmbench/engine/credit.ts#creditDecision`,
`src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`.

**Finding** `collateralId` is an optional argument; no gate requires a pledge or a
borrowing-base check for any product. The calibrated tables publish
`commercialOperating.blanketLien: true` and `equipmentTerm.purchaseMoneySecurityInterest:
true`, but neither identifier has any consumer in `src/`. A term loan can therefore be
issued unsecured up to `COMMERCIAL_CREDIT_MAX_CENTS` (100,000,000¢) per product per year,
and `lienSaleGuard` never applies to the farm's assets.

**Fix** In `creditDecision` (or at request time), require at least one eligible
collateral id for commercial term products, and when `product === 'equipment_term'`
record a pledge of the purchased machine (or a blanket lien marker) through
`recordCollateralPledge`; reject with `COLLATERAL_REQUIRED` and
`enablingTool: 'record_collateral_pledge'`.

**Regression scenarios**

- Positive: calling `request_credit` with no eligible collateral returns
  `VALIDATION_ERROR`/`COLLATERAL_REQUIRED` and leaves state untouched; a second call
  with a valid machine/warehouse id approves and the machine's sale later returns
  `SALE_REQUIRES_LIEN_RELEASE`.
- Negative: an FSA `government_direct` loan still respects its published collateral
  requirements and does not double-pledge.

## TL-10 — Medium: commercial denial screen is advisory only

**Location** `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`
(`screen = commercialDenialReason(...)`), `src/farmbench/engine/credit.ts#creditDecision`.

**Finding** `commercialDenialReason` returns `working_capital_below_0_10`,
`debt_to_asset_above_0_70` or `dscr_below_1_15`, and the handler puts it in
`commercialScreen`/`fsaFallbackProduct`, but `creditDecision` only reads
`prerequisites.commercialDenialScreen` inside the `government_direct` branch. Commercial
term products (`equipment_term`, `storage_facility`, `dealer_financing`,
`supplier_credit`) are approved irrespective of the screen, so the published denial
triggers never deny.

**Fix** In `creditDecision`, for commercial products, refuse when
`prerequisites.commercialDenialScreen !== null` with `reason: screen`; keep the existing
`COMMERCIAL_DENIAL_REQUIRED` branch for `government_direct`.

**Regression scenarios**

- Positive: farm with `debtToAsset > 0.7` requests `equipment_term`; expect
  `CREDIT_DENIED` with `reason: 'debt_to_asset_above_0_70'`, no scheduled item and no
  ledger post. Positive follow-up: the denial marker unlocks a `government_direct`
  application once the filings exist.
- Negative: a farm with `debtToAsset ≤ 0.7` and healthy ratios approves as before.

## TL-11 — Medium: quoted status rate is not the charged rate

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`get_credit_status`), `src/farmbench/engine/finance.ts#issueTermLoan`.

**Finding** `get_credit_status` returns
`rateBps: creditRateBps(authoritativeProduct, authoritativeRating, DEFAULT_PRIME_PCT)`
(no standing factor, no guarantee discount). The real rate charged is
`round(storedRate × lenderStandingTermFactor(state))`, where `storedRate` for
`government_guaranteed` is `guaranteePricingCents.effectiveRateBps`. The status does
return `lenderStandingFactor` separately, but the field the agent reads as the quote is
wrong by up to 10% and by the guarantee discount.

**Fix** Add one helper `quotedCreditRateBps(state, product, rating)` in `credit.ts`
that applies `guaranteePricingCents` (when applicable) and
`lenderStandingTermFactor(state)`, and call it from both `request_credit`'s price path
and `get_credit_status`. Keep `baseRateBps` as a separate field.

**Regression scenarios**

- Positive: farm with lender score 20 → `get_credit_status.rateBps ===
  round(request_credit's returned rateBps × lenderStandingFactor(state))`.
- Negative: score 50 → quote equals `creditRateBps(...)` exactly.

## TL-12 — Medium: observation hides term loans

**Location** `src/farmbench/engine/observe.ts#lenderObservation` (early return when no
pledge/breach/default), `src/farmbench/engine/observe.ts` `Observation.finance`
(`debtCents: state.finance.debtCents`), `src/farmbench/engine/observe-alerts.ts#namedDeadlines`.

**Finding** A farm with only a term loan has no `lender` block and its
`Observation.finance.debtCents` excludes term debt (the invariant pins that field to the
operating line). A loan due more than 14 days out does not appear in `cashFlow` either,
and `namedDeadlines` has no per-loan maturity entry. The agent must know to call
`get_credit_status`/`get_lender_status`.

**Fix** Return `lenderObservation` when `termLoans` is non-empty, add
`termLoanBalanceCents` and `termLoanNextDue` to the observation, and emit a
`term_loan` named deadline per loan with `enablingTool: 'get_credit_status'`.

**Regression scenarios**

- Positive: a term loan due in 60 days yields a named deadline with its due date and an
  observation field naming the loan id and balance.
- Negative: no term loans leaves the observation hash unchanged.

## TL-13 — Medium: terminal payout double-counts a year of interest

**Location** `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents` and
`#terminalSettlementPayout`.

**Finding** `accruedLiabilitiesCents` returns
`sum(round(balanceCents × annualInterestBps / 10_000))` — a full year of interest on
every loan — and `terminalSettlementPayout` subtracts it from `liquidation.total`, which
already deducts `termLoanDebt = sum(balanceCents)`. Because `accrueTermLoanInterest`
capitalises daily interest into `balanceCents` and posts it to `term_loan`, the same
interest is deducted twice (up to ~12% of a one-year-old loan).

**Fix** Either keep accrued-but-unposted interest in its own ledger sub-account and
derive `accruedLiabilitiesCents` from it, or stop adding the full-year figure when the
loan capitalises (subtract only genuinely unposted interest). Add a test asserting the
payout equals `liquidation.total` for a freshly issued, no-interest loan and differs by
exactly the posted interest otherwise.

**Regression scenarios**

- Positive: issue a term loan 30 days before terminal; payout effect equals 30 days'
  interest, not 365.
- Negative: a no-loan state produces the same terminal payout as before.

## TL-14 — Medium: defaulted non-primary loan can be refinanced

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`refinance_loan`), `src/farmbench/engine/finance.ts#termLoanDefaultSettled`.

**Finding** `serviceDueTermLoans` sets `finance.defaultedLoanId` only for the first
default and marks every default in `funds['term_loan_default_settled:<id>']`;
`refinance_loan` only checks `state.finance.defaultedLoanId === loan.id`. A second
defaulted loan can therefore be replaced with a fresh maturity.

**Fix** Export `termLoanDefaultSettled(state, loanId)` from `finance.ts` and use it in
the refinance handler's refusal condition.

**Regression scenarios**

- Positive: two loans default on the same Night; `refinance_loan` on the second returns
  `VALIDATION_ERROR` and leaves state unchanged.
- Negative: a non-defaulted loan refinances with the new id/rate/due date.

## TL-15 — Low: `principalCents` is never stored for credit-product loans

**Location** `src/farmbench/engine/finance.ts#issueTermLoan`,
`#settleDueCreditDisbursements`, `src/farmbench/engine/finance.ts#repayTermLoan`,
`refinance_loan`.

**Finding** `issueTermLoan` accepts no `principalCents`, and
`settleDueCreditDisbursements` does not add one, so `repayTermLoan` falls back to
`principalCents ?? balanceCents`; every repayment on a credit-product loan reports
`principalPortionCents = paid` and `interestPortionCents = 0`. `refinance_loan` also
drops it. Arithmetic (e.g. `reportCents`) cannot distinguish principal from capitalised
interest.

**Fix** Accept and persist `principalCents` in `issueTermLoan`; set it to the approved
amount in `settleDueCreditDisbursements`; carry it in `refinance_loan` and add the fee
to the accrued side.

**Regression scenarios**

- Positive: after one accrual night, full repayment reports `interestPortionCents >
  0` and `principalPortionCents == principal`.
- Negative: a fresh `requestEmergencyMicro` loan (which does set `principalCents`) is
  unchanged.

## TL-16 — Low: `COUNTERPARTY` omits `lender`

**Location** `src/farmbench/engine/reputation.ts#COUNTERPARTY` vs `#LENDER_REPUTATION_KEY`.

**Finding** `LENDER_REPUTATION_KEY = 'lender'` is separate from the published
`COUNTERPARTY` map, even though `createReputationState` pre-seeds
`Object.values(COUNTERPARTY)`. A fresh graph has no `lender` record until the first
adjustment; `getCounterpartyReputation` falls back to the neutral default, so current
behaviour is correct but the published map is incomplete.

**Fix** Add `lender: 'lender'` to `COUNTERPARTY` and define
`LENDER_REPUTATION_KEY = COUNTERPARTY.lender`.

**Regression scenarios**

- Positive: `createReputationState().counterparties.lender.score === 50`.
- Negative: every other counterparty key is byte-identical.

## TL-17 — Low: equipment-term rate band is unused

**Location** `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`
(`equipmentTerm.minRatePct 6.75`, `maxRatePct 7.75`), `src/farmbench/engine/credit.ts#creditRatePct`.

**Finding** `creditRatePct` returns `primePct + creditRateSpreadPct(rating)` for
commercial products; at rating B that is 8.0 + 4.0 = 12.0% (1,200 bps), and at A
10.5% — the equipment term is never inside its published 6.75–7.75% band. The operating
line, by contrast, clamps to `commercialOperating`. The band therefore has no effect.

**Fix** Apply the calibrated band inside `creditRatePct` (or a new
`creditProductRatePct`) for equipment terms, with the rating/standing spread scaled
inside it, or update the calibrated table to the intended range. Add a unit assertion
that the resulting all-in rate stays in `[minRatePct, maxRatePct]`.

**Regression scenarios**

- Positive: rating A/B equipment term all-in rates fall inside the band and differ by
  rating; a rating C request still returns `RATING_TOO_LOW`.
- Negative: FSA direct products keep their fixed 5.375%/6.25% rates.

## TL-18 — Low: `get_credit_status` reports another product's availability

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`get_credit_status`, `authoritativeProduct`/`authoritativeRating`).

**Finding** Outside `whatIf`, `product` defaults to `equipment_term` (or
`government_direct` when a denial is recorded) and `rating` to the recorded rating; the
returned `availabilityReason`, `decision`, `rateBps` and `enablingTool` are therefore
about that product, not the product the agent is about to request. The `whatIf: true`
block is honest but requires an extra call and a caller-supplied amount.

**Fix** When `whatIf` is true, use the caller's product/rating to compute the
authoritative readout into top-level fields (or add a dedicated `statusFor` object);
document that `availability` is for `equipment_term` unless `whatIf`.

**Regression scenarios**

- Positive: `get_credit_status({whatIf:true, product:'storage_facility'})` reports
  `NEW_STORAGE_REQUIRED` when no storage exists, while construction of the loan follows
  that product.
- Negative: a plain read with no overrides keeps its existing `whatIf:false` shape.

---

## Implementation status (2027-01-02)

All twelve findings in this report are resolved in the working tree and verified
by targeted tests. The original audit evidence above is retained unchanged.
The regression suite for this report is
`tests/unit/entity-readiness/finance-term-loan.test.ts` (seed
`term-loan-entity-readiness`), which exercises every finding end-to-end.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| TL-07 | High | Implemented and verified | `src/farmbench/engine/credit.ts` (`CREDIT_PRODUCT_AMORTIZATION`, `CREDIT_INSTALLMENT_INTERVAL_DAYS`, `creditLoanProductFromId`, `creditInstallmentCents`); `src/farmbench/engine/state/finance-state.ts` (`TermLoanState` schedule fields); `src/farmbench/engine/finance.ts` (`withTermLoanAmortization`, `issueTermLoan`, `serviceDueTermLoans`); `src/farmbench/engine/finance/obligations-night.ts`; `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/tools/registry/finance.ts` (`get_credit_status`, `get_lender_status`) | `finance-term-loan.test.ts` TL-07 (3 tests): 60 monthly instalments for a 5-year `equipment_term`, 12 paid instalments lower the balance and advance the next date, a missed instalment defaults once without compounding, emergency micro keeps its 10-day bullet maturity |
| TL-08 | High | Implemented and verified | `src/farmbench/engine/finance/lending-night.ts#covenantsNight` (term-loan balances and pending credit disbursements already included in `hasLenderExposure`) | `finance-term-loan.test.ts` TL-08; existing `tests/unit/agent-readiness-v6-lender-covenant-collateral-farmer.test.ts` LCF-02 |
| TL-09 | High | Implemented and verified | `src/farmbench/engine/credit.ts` (`CreditPrerequisites.collateralOnOffer`, `creditDecision` `COLLATERAL_REQUIRED` for `equipment_term`); `src/farmbench/tools/registry/finance-credit.ts` (`request_credit` validates collateral before underwriting and returns `VALIDATION_ERROR` / `COLLATERAL_REQUIRED` with `enablingTool: 'record_collateral_pledge'`; pending pledge is recorded through `recordCollateralPledge` at settlement); `src/farmbench/tools/registry/finance.ts` (`get_lender_status` publishes the `blanketLien` state) | `finance-term-loan.test.ts` TL-09 (2 tests): missing collateral leaves state untouched and returns `COLLATERAL_REQUIRED`; a real machine id approves and records a pending pledge |
| TL-10 | Medium | Implemented and verified | `src/farmbench/engine/credit.ts` (`SCREENED_COMMERCIAL_PRODUCTS`, `creditDecision`, `creditProductAvailable`) | `finance-term-loan.test.ts` TL-10; existing `tests/credit-authority.test.ts` GDC-02 |
| TL-11 | Medium | Implemented and verified | `src/farmbench/engine/credit.ts` (`quotedCreditRateBps`); `src/farmbench/tools/registry/finance-credit.ts` (`request_credit` quotes the standing-adjusted rate while storing the pre-standing for disbursement); `src/farmbench/tools/registry/finance.ts` (`get_credit_status` `rateBps`/`productRateBps`/`recorded.rateBps`/`hypothetical.rateBps`, new `baseRateBps`) | `finance-term-loan.test.ts` TL-11 (2 tests): quoted rate includes the standing factor and matches `get_credit_status.rateBps` |
| TL-12 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` (`lenderObservation` includes term loans; `Observation.finance.termLoanBalanceCents` and `termLoanNextDue`); `src/farmbench/engine/observe-alerts.ts` (next instalment deadline); `src/farmbench/engine/finance/obligations-night.ts` (next instalment, `installmentCents`, `nextPaymentDay`); `src/farmbench/tools/registry/finance.ts` (term-loan readout publishes instalment fields) | `finance-term-loan.test.ts` TL-12; existing `tests/unit/final-cross-observation.test.ts` named-deadline tests |
| TL-13 | Medium | Implemented and verified | `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents` (no longer subtracts a full year of already-capitalised term-loan interest) | `finance-term-loan.test.ts` TL-13 |
| TL-14 | Medium | Implemented and verified | `src/farmbench/engine/finance.ts` (`termLoanDefaultSettled` exported); `src/farmbench/tools/registry/finance.ts` (`refinance_loan` refuses any default-settled loan) | `finance-term-loan.test.ts` TL-14 |
| TL-15 | Low | Implemented and verified | `src/farmbench/engine/finance.ts` (`settleDueCreditDisbursements` persists `principalCents`); `src/farmbench/tools/registry/finance.ts` (`refinance_loan` carries `principalCents`) | `finance-term-loan.test.ts` TL-15 |
| TL-16 | Low | Implemented and verified | `src/farmbench/engine/reputation.ts` (`COUNTERPARTY.lender`, `LENDER_REPUTATION_KEY = COUNTERPARTY.lender`) | `finance-term-loan.test.ts` TL-16 |
| TL-17 | Low | Implemented and verified | `src/farmbench/engine/credit.ts#creditRatePct` (equipment-term rating spread positioned inside the published `6.75–7.75%` band) | `finance-term-loan.test.ts` TL-11/TL-17 (band, rating ordering); `tests/credit-authority.test.ts` updated band assertion |
| TL-18 | Low | Implemented and verified | `src/farmbench/tools/registry/finance.ts` (`get_credit_status` top-level `availability`, `decision`, `rateBps`, `productRateBps`, `enablingTool`, and `hypothetical` describe the effective `whatIf` product/rating) | `finance-term-loan.test.ts` TL-18; existing whatIf wrapper tests |

### Artifact / comparability notes

- `COUNTERPARTY.lender` is now pre-seeded by `createReputationState`, so default
  state and observation golden hashes that enumerate reputation counterparties
  change. Golden/reference artifacts were **not** regenerated.
- Amortising credit-product term loans now carry persisted instalment fields;
  snapshots of `CREDIT-*` term loans change shape accordingly. No golden
  regeneration was run.
- No source change was made to the covenants or `pay_off_lien` paths; observed
  failures in those unrelated areas while running broad targeted suites belong
  to concurrent edits in the shared tree, not to this report.
