# Stage 2 — Opening and eligibility

## Scope

Verify that the opening path checks the published eligibility and capacity gates, charges
or credits cash once, records the position with a unique id and dates, and that a rejected
opening posts nothing.

## Opening path

`request_credit` (`src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`,
order 21.6, phase `M/A/E`) is the single loan opener named by `get_credit_status`.
It returns a scheduled `credit_disbursement`; `issueTermLoan` runs in the Night pass when
the schedule comes due, so the loan record and the cash post are created together.

### Published gates that run

| Gate | Implementation | Outcome on failure |
|---|---|---|
| Product allow-list | `REQUESTABLE_CREDIT_PRODUCTS` | `VALIDATION_ERROR` |
| Positive integer amount | `Math.round` + `Number.isSafeInteger`; schema validation at boundary (`validateToolArgs`) | `VALIDATION_ERROR` |
| One pending disbursement per product | `hasPendingCreditDisbursement` | `DUPLICATE_CREDIT_REQUEST` |
| One approved request per product per year | `credit_request:<product>:<year>` marker | `DUPLICATE_CREDIT_REQUEST` |
| Product cap | `creditProductCapCents` → `CREDIT_PRODUCT_CAPS_CENTS` | amount capped (`cappedFromCents`) |
| Eligibility | `creditProductAvailable(product, rating, prerequisites)`: `NO_NEW_CREDIT` (D), `COMMERCIAL_DENIAL_REQUIRED`, `NO_COMMERCIAL_DENIAL`, `RATING_TOO_LOW`, `NEW_STORAGE_REQUIRED`, `SUPPLIER_HOLD` | `CREDIT_DENIED` (+ commercial denial marker for commercial products) |
| Down payment | `storage_facility` 15%, `equipment_term` 20%; cash checked before posting | `INSUFFICIENT_FUNDS` (returns original state) |
| Guarantee fee | `guaranteePricingCents`; fee posted only if cash covers | `INSUFFICIENT_FUNDS` (returns original state) |
| Horizon | `disbursementAbsolute > creditAbsoluteDay(year, 365)` | `LEAD_TIME_EXCEEDS_HORIZON`, no state change (resolved TL-04) |
| Collateral | optional `collateralId` → `recordPendingPledge` | recorded only if supplied; no requirement |

### Cash and record semantics

- Down payment: debit `equipment`/`structures`, credit `cash`, once-key
  `credit_down_payment:<scheduledId>`.
- Guarantee fee: debit `professional_fees`, credit `cash`, guarded by
  `guarantee_fee_paid:<scheduledId>`.
- Scheduled record: `{id: CRD-<year>-<day>-<seq>, kind: credit_disbursement,
  amountCents: approvedAmount, productId}`; sequence persisted in
  `programsState.funds.credit_request_seq` (monotonic; not array length).
- Disbursement (Night): `issueTermLoan` posts debit `cash` / credit `term_loan`,
  id `CREDIT-<product>-<CRD-id>`, rate from persisted `credit_<CRD-id>_rateBps`
  (or `creditRateBps(product,'C',DEFAULT_PRIME_PCT)` fallback), maturity
  `day + CREDIT_PRODUCT_TERM_DAYS[product]`.
- A rejected opening returns the untouched `state` except for the deliberate
  `commercial_denial:<product>` marker on a commercial denial.

## Complete trace

| Element | Detail |
|---|---|
| Public tool / schema | `request_credit`; generated schema + `input-schema-fallbacks` keys (`product`, `amountCents`, `collateralId`, `supplierId`, `ignored` rate/document keys) |
| Registration / availability | one entry `finance-credit.ts`, phase `M/A/E`; no `available` predicate |
| Handler | inline `invoke` in `financeCreditToolEntries` |
| Engine mutation | `postLedgerEntry`, `recordPendingPledge`, `creditProductAvailable`, `creditDecision`, `guaranteePricingCents`, `issueTermLoan` (Night) |
| Night caller | `interestAccrualNight` → `settleDueCreditDisbursements` → `issueTermLoan` |
| Persisted state | `scheduled[]`, `programsState.applications/funds`, `ledger`, `finance.cashCents`, `finance.termLoans[]` |
| Observation / alert | none at open; `get_upcoming_obligations`/`project_cash_flow` expose the scheduled and later the loan |
| Ledger / NAV | balanced postings at both down payment and disbursement; `assertStateInvariants` reconciles `term_loan` ledger with loan sum |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | single registry entry, schema admits handler args |
| Reachable | pass | admitted in M/A/E from the standard opening; rating default B satisfies `equipment_term` |
| Executed | pass (source) | real handler, idempotency markers, persisted sequence, Night settlement |
| Effective | partial | eligibility + caps enforced, **but** no collateral requirement (`TL-09`) and the calibrated commercial denial screen never denies (`TL-10`) |
| Observable | pass | refusal codes name the enabling tool; success returns scheduled id, rate, disbursement date, loan id |
| Settled / durable | pass | unique id, idempotent markers, one balanced post per leg |
| Repeatable | pass | one request per product per year; second cycle allowed in the next year |

## Findings

- **TL-09 (High)** — term products are unsecured: `collateralId` is optional and no
  collateral/borrowing-base gate exists; `CALIBRATED_LENDERS.commercialOperating.blanketLien`
  and `equipmentTerm.purchaseMoneySecurityInterest` have no producer.
- **TL-10 (Medium)** — `commercialDenialReason` is computed and returned in
  `commercialScreen`/`fsaFallbackProduct`, but `creditDecision` only consumes it for
  `government_direct`; a debt-to-asset 0.9 farm can draw up to 100,000,000¢.

## What this stage cannot claim

No dispatcher invocation was performed; the rejection codes and non-mutation claims come
from reading the handler and engine, not from exercised requests.
