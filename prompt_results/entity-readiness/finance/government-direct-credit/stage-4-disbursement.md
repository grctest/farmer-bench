# Stage 4 — Disbursement

**Requirement:** after the documented lag exactly one cash posting and debt record are created
under a unique id, the debt persists through the tick and year boundary, and NAV reconciles.

**Outcome:** Functional in source (`source-verified`, not runtime-probed).

## End-to-end trace

| Layer | Symbol | Observed behaviour | Evidence |
|---|---|---|---|
| Public tool | `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:239`) | On approval computes `disbursementAbsolute = creditAbsoluteDay(year, day) + decision.lagDays`; rejects with `LEAD_TIME_EXCEEDS_HORIZON` when it exceeds day 365 (484-505) before any fee or down payment posts; otherwise schedules one item | source-verified |
| Id | `uniqueId('CRD-<year>-<day>-<sequence>')` + persisted `credit_request_seq` (`finance-credit.ts:532-544`) | Monotonic sequence survives settlement; `uniqueId` guards collisions against `state.scheduled` | source-verified |
| Scheduled item | `finance-credit.ts:678-689` | `{ kind: CREDIT_DISBURSEMENT_KIND, productId: product, amountCents: approvedAmountCents, dueYearIndex, dueDay }` | source-verified |
| Night caller | `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:180`) → `interestAccrualNight` (`src/farmbench/engine/finance/lending-night.ts:103`) → `settleDueCreditDisbursements` (`src/farmbench/engine/finance.ts:1007`, called at `lending-night.ts:113`) | Runs every Night phase, after `serviceDueTermLoans`, before `settlementSweepsNight` / `covenantsNight` | source-verified |
| Engine mutation | `settleDueCreditDisbursements` (`finance.ts:1007`) | Selects items matching `kind`, `dueYearIndex === clock.yearIndex` and `dueDay === clock.day`; calls `issueTermLoan`; removes the scheduled item; emits a `CREDIT_DISBURSED` notice | source-verified |
| Ledger effect | `issueTermLoan` (`finance.ts:483`) → `applyEffects` post | One balanced posting: `cash` debit and `term_loan` credit for `amountCents`; one `TermLoanState` appended with `id = CREDIT-<product>-<scheduledId>`, rate from `credit_<id>_rateBps`, maturity `day + CREDIT_PRODUCT_TERM_DAYS[product]` | source-verified |
| Duplicate guard | `issueTermLoan` (`finance.ts:503-505`), `hasPendingCreditDisbursement` (`credit.ts:1031`) | Throws on a duplicate loan id; the handler refuses a second pending disbursement for the same product | source-verified |
| Rate at issue | `creditDisbursementRateKey` (`credit.ts:863`), scaled by `lenderStandingTermFactor` (`credit.ts:919`) in `issueTermLoan` | approved rate is persisted at request time and re-read at settlement | source-verified |
| Observation | `CREDIT_DISBURSED` notice; `get_credit_status` term loan list; `get_credit_status.nextDue` | loan appears in `termLoans` after settlement. Pending disbursement is not listed (GDC-06) | source-verified |
| Durability / NAV | `computeNav` (`src/farmbench/engine/scoring.ts:934`) | subtracts `termLoanDebt` from all `state.finance.termLoans` (excluding land mortgages), so cash +A and liability +A leave NAV unchanged | source-verified |
| Repayment | `repay_term_loan` (`src/farmbench/tools/registry/finance.ts:697`) | Pays accrued interest then principal from cash; accepts the `CREDIT-…` loan id | source-verified |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Disbursement only after the scheduled lag | Yes — matched on `dueDay`/`dueYearIndex`, not before | source-verified |
| Exactly one cash posting per disbursement | Yes — one `post` with two legs inside `issueTermLoan`, and the scheduled item is removed | source-verified |
| Exactly one debt record, unique id | Yes — `CREDIT-<product>-<scheduledId>`; duplicate id throws | source-verified |
| Horizon guard before money moves | Yes — `LEAD_TIME_EXCEEDS_HORIZON` returns before fee/down payment | source-verified |
| Debt persists through tick and year boundary | Yes — `TermLoanState` in `state.finance.termLoans`, interest accrues in `accrueTermLoanInterest` | source-verified |
| NAV reconciles | Yes — liability is included in `computeNav`; no free cash created | source-verified |
| Pending disbursement observable after the request | No — only in the immediate `request_credit` response (GDC-06) | source-verified |
| Runtime execution | Not probed — no fixed-seed dispatcher run was executed | — |

## Determination

**Functional in source** (`source-verified`). The path is single-writer and idempotent: one
scheduled item yields one term loan, one cash posting and one debt record under a unique id.
Runtime success is not claimed because no dispatcher probe was authorised.

