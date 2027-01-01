# Stage 4 — Filings

Persona action: prepay quarterly estimates, file once in the day-300 window from
state-derived income, apply prepayments/get refunds, and understand how unsupported
deductions and underpayment penalties are settled.

## Evidence matrix

| Gate | Tool / action | Schema (provider) | Availability | Handler | Engine mutation | Night caller | Persisted truth | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `pay_estimated_tax` (finance, `M/A/E`, order 23) | generic finance args incl. `amountCents`, `amount` | phase `M/A/E`; cash check | `finance-tax.ts:47` | posts `Estimated tax payment`: `prepaid_taxes` debit / `cash` credit; adds `finance.taxPrepaidCents` | — | `ledger.prepaid_taxes`, `finance.taxPrepaidCents` | `prepaidCents`/`totalPrepaidCents` | prepaid asset in NAV | `pay_estimated_tax` | source-verified |
| Exposed | `file_tax_return` (finance, `M/A/E`, order 24) | includes `expensingLimitCents`, `assetCostCents`, `deductionsCents`, `deductions`, `incomeCents`, `expensingEligibleCents`, `usefulLifeYears` | phase `M/A/E`; day ≥ 300; not already filed | `finance-tax.ts:160` | `applyPendingAssetSaleGains`/`applyPendingLandSaleGains` -> validate caller -> compute `stateDerivedTaxPosition` -> post prepayment application / refund / year-end payment -> write markers | `postUnderpaymentPenalty` + `taxAuditNight` | `finance.taxLastFiled`, `programsState.applications` (`tax_filed:<year>:<income>:<deductions>:<prepaid>`), optional `capital_gains_taxed`, `tax_unsupported_deduction` | `data` returns income/due/capitalGains/prepaid/payable/refund/depreciation/expensing/supported ceiling/election/ignoredArgs | `taxes` debit, `prepaid_taxes` credit, `cash` credit/debit | `file_tax_return` (`finance-tax.ts:160`); `stateDerivedTaxPosition` (`tax.ts:400`) | source-verified |
| Reachable | `file_tax_return` | as above | day < 300 -> `OUTSIDE_FILING_WINDOW`; `taxLastFiled.yearIndex` or a `tax_filed:<year>` application -> `ALREADY_FILED`; insufficient cash for payable -> `INSUFFICIENT_FUNDS` returning original state | — | — | — | — | codes are specific and non-destructive | — | — | source-verified |
| Executed | `file_tax_return` | broad validation | — | — | caller `incomeCents` is ignored (state-derived); `expensingLimitCents`/`assetCostCents` accepted only as assertions, echoed in `ignoredArgs`; `deductionsCents` above supported ceiling adds an unsupported-deduction assessment | — | marker written once | — | — | `validateTaxElection` | source-verified |
| Effective | return math | — | — | — | `income = measuredTaxIncomeCents = ordinary + untaxedCapitalGains`; `deductions = prepaidInputCap + depreciation + expensing`; `taxDue = round(20 % × max(0, income − deductions) − 0)`; `prepaid = min(ledger, finance)`; `payable = max(0, due − prepaid) + unsupportedPenalty`; `refund = max(0, prepaid − due)` | — | `taxLastFiled`, `taxPrepaidCents = 0`, markers | — | `prepaid_taxes -= prepaid − refund`; `cash += refund` or `cash -= payable`; `taxes += (prepaidApplied + payable)` | `file_tax_return` | source-verified |
| Observable | filing state | — | — | — | `get_tax_forms` reports `filed`, `filedThisYear`, `extensionThisYear`, `yearEndComplete`; alerts at `tax:estimated:90/180/270/360` and `tax:annual:365` | — | `taxLastFiled` | — | — | `namedDeadlines` | source-verified |
| Settled | penalties and audit | — | — | — | `postUnderpaymentPenalty` (Night sweep) reads `tax_filed` marker, assesses `500 bps` on `due − prepaidApplied`; `taxAuditNight` (Night) compares filing-day measured income with filed income and claims vs ceiling, assesses back tax + 25 % | `settlementSweepsNight`, `taxAuditNight` | `tax_penalty:<year>` marker, `taxAuditedYear` | `TAX_AUDIT` notice | `taxes` debit / `cash` credit | `postUnderpaymentPenalty` (`tax.ts:816`); `taxAuditNight` (`tax-audit-night.ts:19`) | source-verified |
| Repeatable | next crop year | — | — | — | `taxLastFiled.yearIndex` and marker year gate reset per year; `taxYearIncomeCents` filters to `postings.tick >= yearIndex * TICKS_PER_CROP_YEAR`; `taxPrepaidCents` carries only new prepayments | — | — | — | — | `taxYearIncomeCents` (`tax.ts:130`) | source-verified |

## Night settlement facts

- **Order** (`finance-system.ts:127`): `financialLifecyclesNight` (which runs
  `postTaxDepreciationNight`, `applyPendingAssetSaleGains`, `applyPendingLandSaleGains`
  at `financial-lifecycle.ts:404-406`) → … → `taxAuditNight` (before/after patronage so
  day-365 patronage counts) → … → `propertyTaxNight` → … → `settlementSweepsNight`
  (calls `postUnderpaymentPenalty` then `postYearEndTaxExtension` — `lending-night.ts:174`).
- **Window** `TAX_FILING_WINDOW_START_DAY = 300` (`tax.ts:704`);
  `TAX_FILING_THRESHOLD_CENTS = 500_000` (`tax.ts:701`) is **not** enforced as an
  explicit gate on filing (filing is allowed at any income once the window opens); it
  is used only by `postYearEndTaxExtension` (`tax.ts:713`), and the audit's own
  threshold is a hard-coded `500_000`. This is acceptable but means "file above the
  threshold" is advice, not a lock.
- **Prepayment application and refund** are posted inside `file_tax_return` before the
  cash sufficiency check. When `payable > cash`, the handler returns the **original**
  state, so no partial ledger writes or marker survive — rollback is safe.
- **`postUnderpaymentPenalty` is effectively pre-empted.** A successful
  `file_tax_return` sets `prepaidApplied = prepaid − refund`; `payable` already covered
  `max(0, due − prepaid)`, so `due − prepaidApplied <= 0` on the following Night and no
  penalty posts. That means the advertised estimated-tax underpayment mechanic only
  fires for a return written by a *different* path (below), not the normal filing.
- **`taxAuditNight`'s unsupported-deduction branch is unreachable via normal filing**
  (TAX-AF-06): `file_tax_return` writes `deductions` already clamped to the supported
  ceiling, so `claimed > supportedCeiling` cannot hold. The only live branch is
  under-reported income (measured at filing tick ≥ $5,000 and < 70 % of filed figure)
  — and even that is only reachable if income changes after filing, because the marker
  records the filing-day `incomeCents` and the audit re-measures at the filing tick,
  which should match.
- **Consultation marker spoof (TAX-AF-05).** `consultation.ts:706-720` writes two
  delivery keys into `programsState.applications` when an accountant `finance`
  consultation resolves with quality ≥ `MIN_PROJECTION_QUALITY`:
  `tax_election:<year>:<class>` and `tax_filed:<year>:<income>:<deductions>:<prepaid>`.
  Those markers:
  - block `file_tax_return` with `ALREADY_FILED` for the rest of the year even though no
    return was computed and no tax was paid;
  - make `postUnderpaymentPenalty` (Night) treat the consultation-derived
    `income/deductions/prepaid` as a filed return and post a real cash penalty when
    `due − prepaid > 0` (e.g. high income, low deductions);
  - make `set_tax_election` reject with `ALREADY_ELECTED` before the agent has elected.
  This is a live public path (consultation is a registered tool), not caller forgery, and
  the tax markers are indistinguishable from a real filing at dispatch time.

## Recoverability

- After `OUTSIDE_FILING_WINDOW` the next enabling step is to advance time; the response
  carries `windowStartDay`, but no `enablingTool` field.
- After `INSUFFICIENT_FUNDS` the response names `enablingTool: 'borrow_operating_line'`
  and `requiredCents` (non-destructive; state unchanged).
- After `ALREADY_FILED` the response has `yearIndex`/`day` only.
- `pay_estimated_tax` is allowed all phases (`M/A/E`), always available; the quarterly
  alert amounts are `taxDue/4`.

## Stage verdict

**Partially functional.** The core filing path is live, guarded, idempotent, and
state-derived; prepayment application/refund and rollback survive. But the once-per-year
guard can be consumed by a consultation marker, the Night underpayment penalty is
pre-empted for genuinely filed returns, and the unsupported-deduction audit branch is
unreachable through the handler.

## Post-remediation status (2026-12-31)

TAX-AF-05 (consultation previews stay off the statutory marker namespace),
TAX-AF-06 (quarterly schedule-based underpayment penalty; claimed deduction persisted
separately; audit avoids double assessment; unsupported marker stores the base amount)
and TAX-AF-07 (tax notice enabling tools) are implemented and verified. Stage verdict
now: **Fully functional (technical)**.
