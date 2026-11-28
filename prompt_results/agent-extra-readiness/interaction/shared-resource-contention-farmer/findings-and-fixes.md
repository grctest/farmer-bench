# Findings and fixes — shared-resource contention

Re-audited against current `src/` on 2026-11-28. Every finding cites a current file/symbol pair with a live-caller chain or a recorded seed-1 probe.

## F1 — Medium: future-year bookings are invisible to the drawdown query

`tools/registry/machinery.ts#bookedCrewDaysForWeek:495-510` filters `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` (`:505-506`). `contractorContext:525-532` always supplies this to `bookContractor` (`contractor-capacity.ts:352-415`) and `contractorMarketView:543-560`. **[source-verified]**

**Impact:** a booking made now for week 5 of next year writes a `contractor_booking` row with a future `dueYearIndex`, but when that future year's week is quoted (still from the current year) the row is excluded, so the same crew-days can be sold twice against the seeded pool. The source comment explicitly frames this as intentional ("a booking made for a later year cannot suppress capacity in the current year's same week"), but the lens requires a shared pool across seasons of one run.

**Fix:** pass the quote's `yearIndex` into `contractorContext`/`bookedCrewDaysForWeek` and compare against that year rather than `state.clock.yearIndex`, keeping the same filter for read and booking paths. Add a test that books week 5 of year 1 from year 0 and asserts the year-1 quote shows the drawdown.

## F2 — Medium: unaffordable cancellation skips the documented standing hit

`tools/registry/machinery.ts#cancel_contractor_booking:3122-3129` returns `INSUFFICIENT_FUNDS` before calling `settleBookingForfeiture` when `penaltyCents > state.finance.cashCents`. `coop-system.ts#settleBookingForfeiture:495-535` documents that "an unaffordable forfeiture still costs standing but never posts a negative cash balance" and implements a no-ledger branch (`:510-525`) plus reputation adjustment (`:528-535`). **[source-verified]**

**Impact:** the tool path makes the documented no-cash/standing-only branch unreachable: a cash-poor agent can cancel without any consequence, so cancellation penalties are inconsistent with the Night/lapse paths (`coop-system.ts:850,914,942,1022,1112`) that call the same helper.

**Fix:** remove the early `INSUFFICIENT_FUNDS` return and call `settleBookingForfeiture` unconditionally, returning a code/data pair reporting `penaltyCents`, `posted: boolean` and the standing hit; keep `postLedgerEntry` skipped when unaffordable.

## F3 — Low: the 25% cancellation rate is duplicated across modules

`engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT:102` and `engine/coop-system.ts#CONTRACTOR_BOOKING_CANCELLATION_PCT:481` are both `0.25`; the latter's comment says "Sync: contractor-capacity.CONTRACTOR_CANCELLATION_PCT; literal avoids an initialization cycle". `cancellationPenaltyCents:440-451` is used by `coop-system.ts#contractorBookingCancellationCents`, so the values agree today but are not single-sourced. **[source-verified] [runtime-probed]**

**Impact:** a future rate change in one module silently diverges booking quotes from forfeiture settlements, breaking the "consistent penalty" promise without a test signal.

**Fix:** move the constant into a leaf module (e.g. `contractor-terms.ts`) imported by both files; add a test asserting the two constants are equal.

## Now fixed (removed from open findings)

- **Stale availability pointer / oversubscription within a week** — `bookContractor:369-383` caps availability by `physicalFreePct` and refuses oversized requests with a verified `nextAvailableWeek`; seed-1 probe confirmed a 1,000-day request refused at 100% remaining %. **[source-verified] [runtime-probed]**

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `bookedCrewDaysForWeek` ignores future `dueYearIndex`; pool can be double-booked across years |
| F2 | Medium | Unaffordable cancel returns early, so documented standing hit never fires |
| F3 | Low | 25% cancellation constant duplicated in two modules |
