# Stage 4 — Filings: threshold, cash-basis income, estimated tax, penalties

Intended behavior: `lat.md/finance.md#Obligations, tax, and bankruptcy` names `taxableIncome`, `estimatedTaxDue`, `TAX_FILING_THRESHOLD_CENTS`, `cashBasisTaxableIncome`, `depreciationExpenseCents`, `expensingDeductionCents` and `underpaymentPenalty`. `lat.md/finance-night.md#Tax and obligations` says tax audits run at Night before obligations. The agent should see a filing threshold, compute cash-basis income, prepay to avoid a shortfall, and file without being penalized.

## What works now

- **`pay_estimated_tax` is live.** It validates a positive amount, posts `prepaid_taxes` debit / `cash` credit, and increments `finance.taxPrepaidCents` (`src/farmbench/tools/registry/finance.ts:379-431`). Probe: paying 1,000,000c put `prepaid_taxes` at 1,000,000c.
- **`file_tax_return` is a real settlement.** It computes `due` at 2000 bps, applies prepayments, posts refund / balance-due entries, checks cash before paying, zeroes `taxPrepaidCents`, and writes `finance.taxLastFiled` plus a `tax_filed:` application marker (`finance.ts:437-605`). Probe with income 10M, deductions 2M, 7-year straight-line on 7M cost and 5M expensing produced `taxDueCents:400000`, refund 600,000 after 1M prepaid, and two new ledger postings.
- **Underpayment penalty is live and real.** `postUnderpaymentPenalty` runs every Night from `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:90`), reads the filed marker, recomputes due at 2000 bps, and posts a 500 bps penalty to `taxes`/`cash` with an `UNDERPAYMENT_PENALTY` notice, deduped by a `tax_penalty:` key (`src/farmbench/engine/tax.ts:259-337`). Probe with 100c prepaid against 10M income: after a full year `taxes` expense was 2,099,995c (filing balance + 99,995c penalty) and `tax_penalty:0` was recorded.
- **Tax audit is live.** `taxAuditNight` runs eighth in Night order (`src/farmbench/engine/finance-system.ts:104`), and after day 300 compares filed income with ledger-measured income, posting back tax plus a 25% penalty when filed income is under 70% of measured income on at least $5k (`src/farmbench/engine/finance/tax-audit-night.ts:39-131`). Force majeure can waive the assessment.
- **Year-end extension is live by code.** `postYearEndTaxExtension` runs at day 365 in the same sweep (`lending-night.ts:91`) and records a `TAX_EXTENSION_FILED` memo when ledger income is at least `TAX_FILING_THRESHOLD_CENTS` (500,000c) and no return was filed (`tax.ts:178-213`). The seed-1 no-op year had no measured income, so no extension fired — the guard is quiet by design.

## What is broken or missing now

- **The cash-basis income helper is dead.** `cashBasisTaxableIncome` (`tax.ts:48-56`) has **zero callers** anywhere in `src/`; `file_tax_return` uses `taxableIncome` with caller-supplied income/deductions (Stage 2). `prepaidTaxCents` (`tax.ts:34`) and `deferIncome` (`tax.ts:340`) are likewise unwired. The documented cash-basis computation does not drive filings.
- **Filing has no season, threshold, or idempotence.** `file_tax_return` is phase-gated `M/A/E` only, so it accepts a return on day 1 and again on any later day. A probe filed twice in one year with different figures; the second call succeeded, overwrote `finance.taxLastFiled`, and posted another tax payment. `TAX_FILING_THRESHOLD_CENTS` is used only by the extension memo, not to gate the filing tool.
- **The threshold is unrelated to the filing amounts.** A return can be filed with `incomeCents: 0` or with income far below the $5,000 threshold; nothing blocks or warns.
- **Penalty and audit police only gross income.** `postUnderpaymentPenalty` recomputes due from the filed `income`/`deductions` string, and the audit checks `filed.incomeCents < measuredCents * 0.7`. Neither checks that deductions/expensing were backed by assets, so the honest filer with no phantom deductions pays real tax and a 5% penalty while a filer claiming $20M of expensing pays nothing (Stage 2 probe).
- **`get_tax_forms` quarterly guidance is empty before a filing.** Its `suggestedQuarterlyCents` is derived from `lastAnnualDue`, which is 0 unless a return has already been filed (`finance-filings.ts:163-191`). The agent cannot size a prepayment from current-year income.
- **No filing deadline surfaces before it matters.** There is no `tax:filing` deadline in the observation (Stage 1); the only cue is the amountless quarterly notice.

## Exact fixes

1. Make `file_tax_return` call `cashBasisTaxableIncome` with ledger-derived income/deductions and the recorded election amounts; delete the caller-supplied `incomeCents`/`deductionsCents` path or accept them only as `dry_run` overrides (`finance.ts:437-454`).
2. Gate filing to the close window (e.g. day ≥ 300 of `yearIndex`) and reject a second filing for the same `yearIndex` with `ALREADY_FILED`; keep `TAX_FILING_THRESHOLD_CENTS` as a documented no-filing-below gate (`tax.ts:168`).
3. In `postUnderpaymentPenalty` and `taxAuditNight`, validate deductions against the `TaxAssetBasis` seam from Stages 2–3 before accepting a reduced due; treat unsupported deductions as audit adjustments at 2000 bps plus the 25% penalty.
4. Derive `suggestedQuarterlyCents` in `get_tax_forms` from the same ledger-derived annual estimate introduced in Stage 1, not from `taxLastFiled` (`finance-filings.ts:163`).
5. Add the filing/estimated-tax deadlines to `namedDeadlines` and amounts to the quarterly notices as specified in Stage 1.
