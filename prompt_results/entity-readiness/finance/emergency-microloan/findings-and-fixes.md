# Findings and fixes — emergency microloan

Re-derived from current `src/` on 2026-12-18. All findings are **source-verified**; no
runtime probe was run. Severity counts: Critical 0 · High 1 · Medium 0 · Low 3.

---

## EM-REFI — High — `refinance_loan` converts a micro draw into a next-year, dual-accrual loan [source-verified]

**Where.** `src/farmbench/tools/registry/finance.ts#refinance_loan` (order 22, lookup at
`:748-779`, replacement build at `:798-805`, post at `:829-845`); constants
`src/farmbench/engine/lender.ts#REFINANCE_FEE_PCT = 0.01` and
`#REFINANCE_RATE_STEP_UP_BPS = 100`; prefix authority
`src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_PREFIX`.

**Why.** The handler refuses only defaulted and already-refinanced loans; it does not
refuse a micro draw. The replacement id `${loan.id}-refi-${sequence}` still starts with
`EMERG-MICRO-`, so it is classified as an emergency micro loan by
`credit.ts#openEmergencyMicroLoan`, `#emergencyMicroCreditObservation`,
`accrueEmergencyMicroInterest`, `observe-alerts.ts:695` and `compliance-night.ts:181`.
But the replacement is built with `annualInterestBps = 0 + 100`, no `principalCents`
and no `microInterestChargedThroughDay`, and `dueYearIndex = loan.dueYearIndex + 1`:

- `finance.ts#accrueTermLoanInterest` now charges daily interest on 100 bps to the same
  row that `finance.ts#accrueEmergencyMicroInterest` treats as a flat 8%/10-day
  instrument (its charge-day fallback lands on the new due day) — two accrual
  authorities on one loan, neither matching the published terms.
- Maturity moves to the next crop year, past the 365-day horizon, so `serviceDueTermLoans`
  cannot settle it in the run while its balance still counts in NAV debt
  (`scoring.ts#computeNav:829-834`). An agent can therefore dodge the due-day default
  consequence for a 1% fee, breaking the "single solvency effect" contract.

**Exact fix.** In `src/farmbench/tools/registry/finance.ts#refinance_loan`, immediately
after the loan lookup (near `:749-751`), refuse micro loans:

```ts
if (loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)) {
  return { state, code: 'PRECONDITION_FAILED', data: {
    code: 'PRECONDITION_FAILED', loanId,
    reason: 'EMERGENCY_MICRO_NOT_REFINANCEABLE',
    enablingTool: 'repay_term_loan',
  }};
}
```

Import `EMERGENCY_MICRO_LOAN_PREFIX` from `engine/credit.ts` (the single id authority).
If product design instead intends refinance to be legal, the alternative is to mint the
replacement under a neutral prefix (e.g. `TERM-REFI-`) and stamp `principalCents`,
`microInterestChargedThroughDay` and the published rate fields, so the micro accrual
authority stops applying; refusal is preferred because it preserves one instrument,
one rate and one due-day consequence.

**Positive regression.** Draw `EMERG-MICRO-1-40-1`, then call `refinance_loan` with that
id in phase M/A/E: response `PRECONDITION_FAILED`, `reason:
'EMERGENCY_MICRO_NOT_REFINANCEABLE'`, `enablingTool: 'repay_term_loan'`, no ledger post,
loan unchanged, original due day still `50`.

**Negative regression.** A non-micro term loan (e.g. `TERM-...`) still refinances once:
balance `B` → `B + round(0.01·B)`, `annualInterestBps = prior + 100`, due year +1, and
a second refinance of the replacement returns `ALREADY_REFINANCED`.

---

## EM-COMPOUND — Low — the "flat" charge base is the balance, not the drawn principal [source-verified]

**Where.** `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest:601`
(`emergencyMicroLoanInterestCents(loan.balanceCents, 1)`) versus the disclosure
`src/farmbench/tools/registry/finance.ts:615-617`
(`interestChargedPerPeriodCents = drawn.drawnCents * EMERGENCY_MICRO_PERIOD_PCT`) and
`credit.ts#emergencyMicroLoanInterestCents:487-498` whose argument is named
`principalCents`.

**Why.** `balanceCents` includes capitalized prior charges, so a second period would
charge 8% on principal-plus-interest while the published per-period figure and the
simple 292%/yr annual equivalent assume the drawn principal. Source arithmetic shows
the first (and normally only) charge lands on the due day, where `serviceDueTermLoans`
repays or defaults the loan, so compounding is **latent** in the standard flow — one
missing guard away, not an observed overcharge. The prior report ranked this Medium;
this re-run ranks it Low for that reason.

**Exact fix.** In `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest`, charge
the principal base: `emergencyMicroLoanInterestCents(loan.principalCents ??
loan.balanceCents, 1)`, leaving the result capitalized into `balanceCents`. Keep
`accrueEmergencyMicroInterest` as the sole authority. If product design intends
compounding instead, change the disclosure to publish a compounded effective rate and
`set interestChargedPerPeriodCents` from the current balance; do not leave the two
surfaces disagreeing.

**Positive regression.** With a 100,000c principal kept open across two charge days,
each charge is 8,000c and balance after two charges is 116,000c.

**Negative regression.** A capitalized charge never becomes the base of a further
charge; `accruedChargeCents = balanceCents - principalCents` in the observation equals
the sum of the published per-period amounts.

---

## EM-BPS — Low — loan row and `get_credit_status` publish `annualInterestBps: 0` [source-verified]

**Where.** `src/farmbench/engine/finance.ts#requestEmergencyMicro:797`
(`annualInterestBps: 0` in the `TermLoanState`) and
`src/farmbench/tools/registry/finance.ts#get_credit_status:1462-1468` (publishes
`annualInterestBps: loan.annualInterestBps` verbatim). The true rate is published only
in the draw response (`finance.ts:612-614`) and the `emergencyLoan` observation
(`credit.ts#emergencyMicroCreditObservation:240-244`).

**Why.** A reader of the term-loan row can conclude the micro loan is interest-free
even though the flat charge is ~292%/yr equivalent. The same surface reports
`creditRateBps(product)` elsewhere, so the two disclosures disagree.

**Exact fix.** Add a distinct display-only field on `TermLoanState`
(`src/farmbench/engine/state/finance-state.ts#TermLoanState`), e.g.
`publishedAnnualEquivalentBps?: number`, stamp it in `finance.ts#requestEmergencyMicro`
with `EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS`, and publish it beside
`annualInterestBps` in `#get_credit_status`. Do **not** overwrite `annualInterestBps`
with 29,200: `finance.ts#accrueTermLoanInterest` charges that field daily and would
double-charge the flat period accrual.

**Positive regression.** `get_credit_status.termLoans` row for `EMERG-MICRO-...` shows
`annualInterestBps: 0` plus `publishedAnnualEquivalentBps: 29200`, and the observation
shows `annualEquivalentPct: 292`.

**Negative regression.** The Night charge remains exactly one 8% period charge on the
due day; `accrueTermLoanInterest` still charges 0 on the micro row.

---

## EM-RATE — Low — the 8%/10-day rate is provisional [source-verified]

**Where.** `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_PERIOD_PCT = 0.08`,
`#EMERGENCY_MICRO_PERIOD_DAYS = 10`, `#EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT/BPS`;
`tools/registry/finance.ts:534-535` tool description ("about 292% a year").

**Why.** The rate is a published constant with no calibration source in scope and is
punitive by design. Source inspection can prove the arithmetic (8% × 36.5 = 292%/yr
simple equivalent) but cannot establish that the price is economically sound or that a
365-day agent can profitably use the instrument. Per the prompt's scope guardrail this
is reported, not adjusted.

**Exact fix.** Governance/documentation only: attach a provenance marker to the
published terms (e.g. `rateProvenance: 'provisional'` on
`credit.ts#EmergencyMicroCreditObservation` and in the draw response) and calibrate
against a citable short-term-credit source before treating the rate as settled. No
source rate change is made by this audit.

**Positive regression.** Observation and draw response both carry
`rateProvenance: 'provisional'` and the same 292% simple annual equivalent.

**Negative regression.** Charge math still uses `EMERGENCY_MICRO_PERIOD_PCT` exactly
once per 10-day period; no runtime rate change.

---

## Resolved since prior audit

Cross-checked against today's `src/` (and the prior report kept only as a historical
lead). These are **not** re-reported as open:

| ID | Resolution in current source |
|---|---|
| EM-01 (prompt notes) | Distress gate and `NOT_ELIGIBLE` / `get_insolvency_status` — `tools/registry/finance.ts:584-596`, `credit.ts#emergencyMicroDistressReason:268-286` |
| EM-02 (prompt notes) | Published `periodRatePct`, `periodDays`, `annualEquivalentPct`/`Bps`, `interestChargedPerPeriodCents` — `tools/registry/finance.ts:609-617`, `credit.ts#emergencyMicroCreditObservation:239-244` |
| EM-04 (prompt notes) | Persisted sequence and no reuse of repaid ids — `finance.ts#requestEmergencyMicro:769-786`, `#termLoanRepaidKey:832-834` |
| Prior EM-D | Re-derived: the balance is the charge base (source-confirmed), but compounding is latent because servicing removes/defaults on the due day; re-ranked Low as EM-COMPOUND |
| Prior EM-A | Re-derived and retained as EM-BPS with the exact two-surface fix |

The prompt does not specify an EM-03; current source shows no corresponding open defect
for this instrument (the closest candidate, a late-season cross-year draw, is disclosed
through `crossesYearBoundary` and the `MICRO_LOAN_CROSS_YEAR` notice).

## Not reported as findings

- `src/_astro/src/game/finance-plan.ts#EMERGENCY_MICRO_LOAN_PREFIX` duplicates the prefix
  for display only; it has no posting caller and is a drift risk, not an engine authority.
- A draw after day 355 matures past the run horizon; it is disclosed by
  `finance.ts:803-820`, so it is a caveat, not a silent defect.
