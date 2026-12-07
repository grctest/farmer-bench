# Verification - custom trucking

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.trucking = 900`, `PEAK_WEEK.trucking = 31`, `BASE_POOL_CREW_DAYS.trucking = 50`, 3-week spread, 25% cancellation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: recorded-only set (618, 641), enabling tool (684), contractor haul branch (785), single ledger posting (~1085).

## Not verified

- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).
