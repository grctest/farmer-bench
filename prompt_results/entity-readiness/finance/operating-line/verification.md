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
