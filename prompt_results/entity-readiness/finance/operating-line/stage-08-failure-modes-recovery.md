# Stage 8 - Failure modes and recovery

Verdict: **Partial** (source-verified). Each rejection is specific and non-destructive; a repayment that can pay nothing still reports `OK`.

## Evidence matrix

| Failure | Rejection | Effect | Recovery | Class |
| --- | --- | --- | --- | --- |
| Insufficient cash | `INSUFFICIENT_CASH` from `buy_machine`/other tools; draws are separate | none | `borrow_operating_line` | source-verified |
| Draw above the line | `LOAN_LIMIT_EXCEEDED` with `get_lender_status` | none | file package / pledge collateral / repay | source-verified |
| Fractional/negative draw | `VALIDATION_ERROR` | none | resend a positive integer | source-verified |
| Missed rollover | line frozen at `min(line, debt)` + `OPERATING_LINE_FROZEN` notice | capacity reduced, no cash seized | repay from sales | source-verified |
| Covenant breach | waiver fee, cure-by day, spread step-up, markers | priced but non-terminal | cure by day / consent | source-verified |
| Caller-forged price/rate | echoed in `ignoredArgs` | none | - | source-verified |
| Duplicate settlement | interest posts once per Night; distress fee once per crop year | none | - | source-verified |
| Blocked sale (pledged lot) | `SALE_REQUIRES_LIEN_RELEASE` | asset retained | `pay_off_lien` -> `release_lien` | source-verified |
| Repayment that pays nothing | `repay_operating_line` returns `OK` with `paidCents: 0` when cash or debt is zero | none, but not a specific rejection | none needed | source-verified (friction) |

## Trace

`borrow_operating_line`, `repay_operating_line`, covenant and lien paths; every tool returns `{state, code, data}` and `src/farmbench/runner/dispatcher.ts` asserts invariants on the post-invoke state.

## Findings

- `OL-4` (Low): zero-effect repayment reports OK instead of a specific code.
