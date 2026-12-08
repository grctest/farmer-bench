# Verification — emergency microloan

## Fixed evidence setup
- Seed: `42`
- Ruleset: current ruleset
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**

## What was verified (source-verified)
- Registry entry `request_emergency_micro` (`registry/finance.ts:471`) and Night wiring (`lending-night.ts:101-102`).
- Cap `500_000` (`credit.ts:94`), prefix `EMERG-MICRO-` (`credit.ts:129`), period rate `0.08` (`credit.ts:132`), period `10` days (`credit.ts:135`).
- Distress predicate (`credit.ts:142-160`) and inverted handler guard (`registry/finance.ts:508-519`).
- Draw/id/sequence (`finance.ts:676-723`).
- Per-period accrual (`finance.ts:530-593`).
- Due-day servicing and default branch (`finance.ts:596-667`).
- Default consequences (`credit.ts:540-550`).
- Observation of term loans (`registry/finance.ts:1465-1472`).

## What could not be verified
- Runtime draw in a distressed state (no dispatcher probe).
- Full 365-day run and terminal state.
- Whether the generated schema admits the `amount` alias for this tool (only `amountCents` was confirmed in the common key set; `amountCents` is what tests use).

## Queries used
- `grep` for `EMERGENCY_MICRO|emergencyMicro|requestEmergencyMicro|accrueEmergencyMicroInterest|microInterestChargedThroughDay|emergency_micro`.
- `grep` for `repay|payoff|pay_off|serviceDueTermLoans` in `tools/registry`.
- `grep` for `request_emergency_micro` in `tests/`.

## Evidence-class summary
- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt implementation notes; EM-01 and EM-04 claims cross-checked against current source (EM-01 contradicted, EM-04 confirmed).

## Enhancement pass

Re-verified against current source (no runtime re-probe; fixed setup unchanged: seed 42, current ruleset, `standard diversified farm`, 365 days):
- EM-01 inverted distress gate: `tools/registry/finance.ts:508-519`, `engine/credit.ts:142-160` - reproduced.
- EM-02 compounding period charge: `engine/finance.ts:556-561`, `engine/credit.ts:361-371` - reproduced.
- EM-03 no repayment tool: `tools/registry/finance.ts:437`; grep for `repay_term_loan|repayTermLoan|payoff_loan|pay_off_loan` over `src/farmbench` returned 0 matches; `refinance_loan` (`:566-596`) only rolls the loan.
- EM-04 zero persisted rate: `engine/finance.ts:711`, `tools/registry/finance.ts:1465-1471` - reproduced.
- EM-05 repeatable default: `engine/finance.ts:630-636`; corrected to High - the branch returns from the whole function, and a recovered balance reaches the repayment branch that removes the loan while `defaultedLoanId` remains, tripping `engine/state/invariants.ts:1187-1194`.
- EM-06 provisional rate: `engine/credit.ts:132-135` - unchanged.
- NEW-01 annual-equivalent units: `tools/registry/finance.ts:534-541` publishes 292 bps where the true APR is 29,200 bps; `engine/credit.ts:239-241` has the same units error.

What could not be re-verified: runtime draw in a distressed state, the full 365-day run, and whether the generated schema admits the `amount` alias (no dispatcher probe authorized).

Queries used: `grep` for `emergencyMicro|EMERGENCY_MICRO|request_emergency_micro`, `repay_term_loan|repayTermLoan|payoff_loan|pay_off_loan`, `defaultedLoanId`, `recordDefaultReputation`, `annualEquivalent`, `assertState|assertInvariants|assertFinance`; direct reads of `engine/credit.ts`, `engine/finance.ts`, `engine/finance/lending-night.ts`, `engine/reputation.ts`, `engine/state/invariants.ts`, `tools/registry/finance.ts`, `lat.md/finance.md`.

Evidence-class summary (enhancement): source-verified - all findings; committed-artifact - none; runtime-probed - none; historical - the prompt's "resolved since audit" notes, contradicted by EM-01 and EM-02 in current source.
