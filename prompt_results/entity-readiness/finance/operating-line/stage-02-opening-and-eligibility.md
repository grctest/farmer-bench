# Stage 2 — Opening and eligibility (`operating line`)

**Stage verdict: Partially functional (source-verified; OL-03, OL-04).**

| Gate | Evidence |
|---|---|
| Tools | `borrow_operating_line` (order 21, phase M/A/E) for draws; `request_credit` (finance-credit.ts:141) for term products; `request_emergency_micro` (finance.ts:368). |
| Registration | One entry each; generated closed schemas with `amountCents`, `consent`, `product`, `collateralId`. |
| Handler | Draw checks persisted lender-package limit (`lenderLineLimitCents`) and calls `borrowOperatingLine` (finance.ts:268-327); consent granted only with a complete package, no open covenant, rating ≠ D and no collateral-sale marker (`:293-305`). |
| Engine | `borrowOperatingLine` rejects non-positive/excess draws against operating line + pledged headroom, posts debit cash / credit operating loan, updates debt (`finance.ts:232-269`). |
| Scheduler/Night | `request_credit` schedules disbursement after `decision.lagDays` (finance-credit.ts:379-382,426-436); no horizon guard — OL-04. |
| State/invariants | Unique scheduled ids via `uniqueId`; balanced ledger required. |
| Observation/alert | Limit breach returns `LOAN_LIMIT_EXCEEDED` with `enablingTool: get_lender_status`; insufficient cash/non-integer amount returns `INVALID_AMOUNT`. |
| Ledger/NAV | One balanced posting per accepted draw. |
| Symbols | `finance.ts#borrowOperatingLine`; `lender.ts#lenderLineLimitCents`; `finance-credit.ts#request_credit`. |

**Evidence matrix:** eligibility/capacity gates — source-verified; cash posts once — source-verified; rejected opening posts nothing — source-verified (handlers return original state before `applyEffects`). Fractional draw — **gap**: `finance.ts:237` checks only `amountCents <= 0`; `validateEntries` requires positive safe integers (`ledger.ts:411-415`), so a fractional amount throws `TypeError` → `HARNESS_ERROR` instead of `VALIDATION_ERROR` (OL-03). Late disbursement — **gap**: no `day + lagDays > 365` rejection analogous to machinery lead time (OL-04).

**Findings:** OL-03, OL-04. **Regressions:** positive — an integer draw within the limit posts one balanced pair; negative — fractional/over-limit draw returns a typed rejection and changes no cash/debt.
