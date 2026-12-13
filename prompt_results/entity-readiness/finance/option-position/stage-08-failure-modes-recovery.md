# Stage 8 - Failure modes and recovery

Verdict: **Partial** (source-verified). Rejections are specific and non-destructive; recovery from a long option is limited by the missing close path.

## Evidence matrix

| Failure | Rejection | Effect | Recovery | Class |
| --- | --- | --- | --- | --- |
| Insufficient cash | `INSUFFICIENT_FUNDS` with `borrow_operating_line` | none posted | draw on the line | source-verified |
| Ineligible strike/contract | `VALIDATION_ERROR` with the contract bounds | none | resend valid terms | source-verified |
| Duplicate position id | `VALIDATION_ERROR` with the existing position | none | choose another id or omit | source-verified |
| Missed expiry | auto-settled at expiry | cash by intrinsic | none needed | source-verified |
| Short before expiry | `PRECONDITION_FAILED` in `settle_option` | none | wait for expiry | source-verified |
| Caller-forged mark/exercise | echoed in `ignoredArgs` | none | - | source-verified |
| Duplicate settlement | `ALREADY_SETTLED` | none | - | source-verified |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` for pledged assets | retained | `pay_off_lien`/`release_lien` | source-verified |
| Recovering a long's time value | no path; early exercise pays intrinsic only | forfeits time value | none | source-verified |

## Trace

`open_option`, `settle_option`, Night mark/margin/expiry; invariants asserted post-invoke in `src/farmbench/runner/dispatcher.ts`.

## Findings

- `OP-2` is the recovery gap for long positions.
