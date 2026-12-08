# Operating line — verification

## Fixed setup
- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**.
- No dispatcher probe was authorized, so all runtime behaviour is **not re-probed**.

## Verified (source-verified)
- `borrowOperatingLine` posts balanced cash/operating_loan entries and increments `debtCents` (`src/farmbench/engine/finance.ts:273-311`).
- `repayOperatingLine` clamps to cash and debt and posts the reverse entry (`finance.ts:319-364`).
- `accrueInterest` prices from persisted debt and a caller-free rate derived in Night (`finance.ts:367-410`, `finance/lending-night.ts:71-99`).
- `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:783`) and `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` (`credit.ts:94`) are exported and consumed.
- Standing factor is applied to line spread and term rate (`lending-night.ts:85-98`, `finance.ts:436-445`).
- Day-275 rollover freezes the line non-destructively when the package/breaches fail (`lender.ts:1126-1160`).
- Covenant check at day 306 with 500000c / 0.6 / 1.2 / 200000c thresholds and waiver remedy (`lender.ts:90-98,540-558,972-1071`).
- Lien gate: pledged collateral cannot be sold without a release, and release requires a payoff artifact (`lender.ts:767-825`, `tools/registry/finance-credit.ts:889-949`).
- NAV includes operating debt and term-loan balances (`scoring.ts:618-622`).
- Registry entries exist once for `borrow_operating_line`, `repay_operating_line`, `request_emergency_micro`, `get_credit_status`, `get_lender_status` (`tools/registry/finance.ts:329,437,471,1078,1261`).

## Not verified
- `availableToolsForState` gating per phase (not traced).
- Any runtime 365-day path, solvency, or profitability for seed 42.
- Whether the opening scenario actually supplies a non-zero `operatingLineCents` (opening-state values were not inspected).
- Second-cycle persistence was reasoned from year-scoped markers, not executed.

## Queries / reads used
- `glob lat.md/*.md`, `glob src/farmbench/**/*.ts`
- `grep "export function (borrowOperatingLine|issueTermLoan|...)"`
- `grep "export (const|function) (DEFAULT_PRIME_PCT|lenderStandingTermFactor|...)"`
- Direct reads of `lat.md/finance.md`, `lat.md/finance-night.md`, `engine/finance.ts`, `engine/credit.ts`, `engine/lender.ts`, `engine/finance/lending-night.ts`, `engine/reputation.ts`, `engine/scoring.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts`.

## Evidence-class summary
- source-verified: all findings and stage claims above.
- committed-artifact: none used.
- runtime-probed: none.
- historical: none relied upon.

## Enhancement pass

Re-verified from current source (runtime still not re-probed; fixed setup unchanged):

- OL-F1 reproduced: `get_credit_status` data (`finance.ts:1199-1253`) has no `operatingLineCents`, `debtCents` or standing factor, while `get_lender_status` publishes them (`finance.ts:1395-1494`).
- OL-F2 reproduced with corrected scope: `accrueInterest` (`finance.ts:367-410`) increments both `debtCents` and `accrued_interest`, and `repayOperatingLine` (`:319-364`) debits only `operating_loan`. The two ledger liabilities still sum to `debtCents`; the defect is that `operating_loan` can go negative while `accrued_interest` remains, and `pay_off_lien` reads `operating_loan` (`finance-credit.ts:990`).
- OL-F3 reproduced: inline standing factor at `lending-night.ts:85-98`; helper at `credit.ts:777-780`; both equal 1.0 at score 50.
- OL-F4 reproduced: no opening tool, `operatingLineCents` from opening state, `lenderLineLimitCents` null until filed (`lender.ts:416-424`).
- OL-F5 reproduced: `requestEmergencyMicro` wraps the due date without a horizon check (`finance.ts:691-722`).
- New: `new_debt_without_consent`/`lender_consent:new_debt` are never cleared and are not year-stamped (`finance.ts:387-415`, `lender.ts:953,981-987`) → NEW-01; `repay_operating_line` reports the requested amount rather than the clamped payment (`finance.ts:437-466`) → NEW-02.

Queries used in this pass: `grep` for `new_debt_without_consent|lender_consent:new_debt|COVENANT_NEW_DEBT_MARKER`, `recordDefaultReputation|adjustReputation`, `lenderLineLimitCents|rolloverOperatingLine|OPERATING_LINE_DUE_DAY`; reads of `engine/finance.ts`, `engine/effects.ts`, `engine/ledger.ts`, `engine/lender.ts`, `engine/reputation.ts`, `engine/finance/lending-night.ts`, `tools/registry/finance.ts` and `lat.md/finance.md`.

What could not be re-verified: any runtime 365-day path, solvency or profitability; whether the permanent covenant markers are an intentional lifetime sanction. Those remain not re-probed / product-decision.

Enhancement evidence classes: source-verified for every original and new finding; no runtime-probed or committed-artifact claim was added.
