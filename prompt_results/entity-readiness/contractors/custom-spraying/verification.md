# Verification - custom spraying

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.spraying = 900`, `PEAK_WEEK.spraying = 16`, `BASE_POOL_CREW_DAYS.spraying = 40`, 3-week spread, 25% cancellation, quote/booking helpers.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: immediate pass without product/rate -> `ENABLING_TOOL_REQUIRED` (`spray_field`) at ~1000; `WO-CONTRACTOR-SPRAY` at 1015; single ledger posting at ~1085.

## Not verified

- Runtime dispatch, exact PHI/REI/pollinator gates inside the spray settlement (shared with the sprayer-hygiene audit), and the `RangeError` vs result-object boundary (CT-N1).
- Any economic outcome (no probe).
