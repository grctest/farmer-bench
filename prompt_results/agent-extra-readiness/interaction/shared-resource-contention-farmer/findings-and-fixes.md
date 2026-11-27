# Findings and fixes — shared-resource contention

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain. No runtime probe was run (bun unavailable); see [README.md](README.md).

## F1 — Medium: future-year bookings are invisible to the drawdown query

**File/symbol:** `tools/registry/machinery.ts#bookedCrewDaysForWeek:495-510` filters `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` (`:505-506`). `contractorContext:513-522` always supplies this to `bookContractor` (`contractor-capacity.ts:352-415`) and `contractorMarketView:546-549`.

**Impact:** a booking made now for week 5 of next year writes a `contractor_booking` scheduled row with a future `dueYearIndex`, but when that future year's week is quoted (still from the current year) the row is excluded, so the same crew-days can be sold twice against the seeded pool. The cross-week guarantee holds only within the booking year.

**Fix:** pass the quote's `yearIndex` into `contractorContext`/`bookedCrewDaysForWeek` and compare against that year rather than `state.clock.yearIndex`, keeping the same filter for read and booking paths. Add a test that books week 5 of year 1 from year 0 and asserts the year-1 quote shows the drawdown.

## F2 — Medium: unaffordable cancellation skips the documented standing hit

**File/symbol:** `tools/registry/machinery.ts#cancel_contractor_booking:3075-3083` returns `INSUFFICIENT_FUNDS` before calling `settleBookingForfeiture` when `penaltyCents > state.finance.cashCents`. `coop-system.ts#settleBookingForfeiture:493-499` documents that "an unaffordable forfeiture still costs standing but never posts a negative cash balance" and implements a no-ledger branch at `:510-525` plus reputation adjustment at `:528-530`.

**Impact:** the tool path makes the documented no-cash/standing-only branch unreachable: a cash-poor agent can cancel without any consequence, so cancellation penalties are inconsistent with the Night/lapse path that calls the same helper.

**Fix:** remove the early `INSUFFICIENT_FUNDS` return and call `settleBookingForfeiture` unconditionally, returning a code/data pair that reports `penaltyCents`, `posted: boolean`, and the standing hit; keep `postLedgerEntry` skipped when unaffordable.

## F3 — Low: the 25% cancellation rate is duplicated across modules

**File/symbol pairs:** `engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT:102` and `engine/coop-system.ts#CONTRACTOR_BOOKING_CANCELLATION_PCT:481` are both `0.25`; the latter's comment says "Sync: contractor-capacity.CONTRACTOR_CANCELLATION_PCT; literal avoids an initialization cycle". `cancellationPenaltyCents` (`contractor-capacity.ts:440-451`) is re-exported and used by `coop-system.ts#contractorBookingCancellationCents:487-491`, so the two values agree today but are not single-sourced.

**Impact:** a future rate change in one module silently diverges booking quotes from forfeiture settlements, breaking the "consistent penalty" promise without any test signal.

**Fix:** move the constant into a leaf module with no cycle (e.g. a new `contractor-terms.ts`) and import it from both files; add a test asserting `CONTRACTOR_BOOKING_CANCELLATION_PCT === CONTRACTOR_CANCELLATION_PCT`.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `bookedCrewDaysForWeek` ignores future `dueYearIndex`; cross-year pool can be double-booked |
| F2 | Medium | Unaffordable cancel returns early, so documented standing hit never fires |
| F3 | Low | 25% cancellation constant duplicated in two modules |
