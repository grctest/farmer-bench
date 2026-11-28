# Stage 3 — Borrowing (liquidity-manager farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`borrow_operating_line`, `request_credit` (term) and `request_emergency_micro` use state-derived rating/rates/caps, require lender documents/down payment/covenant consent, and schedule disbursements; caller rating/prime/amount overrides are ignored on mutating paths.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `borrow_operating_line` (M/A/E) | `finance.ts:259` | source-verified |
| `request_credit` (M/A/E) | `finance-credit.ts#financeCreditToolEntries` | source-verified |
| `request_emergency_micro` (M/A/E) | `finance.ts:368` | source-verified |
| Underwriting | `credit.ts#creditDecision:215` / `#EMERGENCY_MICRO_LOAN_CAP_CENTS`; `calibrated-finance.ts#CALIBRATED_LENDERS` | source-verified |
| Debt mutation | `finance.ts#borrowOperatingLine:232` / `#issueTermLoan:370` / `#syncDebt:273` | source-verified |

## Complete trace

- **Public tool/action & schema:** three M/A/E tools, single-registered.
- **Registration & availability:** `finance.ts`/`finance-credit.ts`; gated by cash/covenants/documents.
- **Handler:** `request_credit` ignores caller rating/prime; emergency micro capped at state-derived cap.
- **Engine mutation:** `borrowOperatingLine`/`issueTermLoan` post cash and debt once; scheduled disbursement created.
- **Scheduler/Night caller:** Night interest accrual and service (stage 4).
- **Persisted state/invariants:** unique loan/scheduled IDs; integer cents.
- **Observation/alert:** `get_credit_status` discloses enabling tool `request_credit`.
- **Ledger/NAV settlement:** cash/debt post once; liabilities in NAV.
- **Exact source symbols:** `finance.ts#borrowOperatingLine/#issueTermLoan`, `credit.ts#creditDecision`, `finance-credit.ts#financeCreditToolEntries`.

**No finding on mutating paths.** V34-01 concerns the read-only `get_credit_status` what-if surface (recorded here; see stage 5/findings).
