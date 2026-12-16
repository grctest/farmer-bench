# Findings and fixes - `verify_field`

## VER-A1 - Verification pricing runs after the check and cannot re-run it (Low)

- Evidence: `priceMissingRecord` prices documentation debt from an outcome (`lat.md/scheduler.md`; `src/farmbench/tools/registry/scheduler-verification.ts`), so a wrong underlying check result is not corrected by the price.
- Fix: Document that verification is a documentation gate, not a re-check, and expose the outcome reasons verbatim in the result.
- Positive regression: A missing-record outcome posts exactly one bounded cost.
- Negative regression: A PASS outcome posts zero.
