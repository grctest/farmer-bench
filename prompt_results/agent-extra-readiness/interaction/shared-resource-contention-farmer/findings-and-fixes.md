# Findings and fixes - shared-resource contention farmer

Severity-ranked, source-verified. No dispatcher probe was run.

Counts: **0 high, 2 medium, 2 low**.

---

## F1 - MEDIUM - Booking-row capacity readout uses year 0 and a single booking, disagreeing with the market tool

**Evidence**

- `src/farmbench/engine/observe-views.ts:4751-4752`: `weekIndex` is derived from
  `item.dueDay` only; `dueYearIndex` is ignored for the pool lookup.
- `:4777-4785`: `contractorAdjustedRemainingPct(contractorWeekQuote(seed, service, weekIndex), { bookedCrewDays: item.quantity ?? 0, contractorScore })` -
  no `yearIndex` argument (so 0), and only this booking's quantity rather than the week total.
- `:4815-4821`: `quotedRatePerAcre` calls `contractorWeekQuote(...)` again with no year.
- The market view does it correctly: `src/farmbench/tools/registry/machinery.ts:468-477` passes `state.clock.yearIndex` and `contractorContext` (all bookings).

**Impact**

An agent reconciling a booking row against `get_contractor_market` sees different remaining capacity and rate for the same booking in year 1+, and a future-year booking is displayed against this year's pool.

**Fix**

Build the machinery-status booking row from the same `contractorMarketView` row for `(service, dueYearIndex, weekIndex)` - one authority - or pass `item.dueYearIndex ?? clock.yearIndex` and `contractorContext(state, service, weekIndex)`.

---

## F2 - MEDIUM - Drawdown context filters by the session clock year, not the year being quoted, so future-year bookings do not bound each other

**Evidence**

- `src/farmbench/tools/registry/machinery/hire-contractor.ts:108-131`:
  `bookedCrewDaysForWeek` keeps items with
  `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex`.
- The booking path prices a future window with `bookingYearIndex`
  (`:489-493`, `:550-552`), and `nextAvailableWeekForService` (`:179-196`) also
  uses the current-year context.
- `bookContractor` consumes the context for the physical-free cap
  (`src/farmbench/engine/contractor-capacity.ts:370-395`).

**Impact**

Two bookings made in the current year for the same week of the next year each see zero prior drawdown and can jointly exceed that week's pool. The `nextAvailableWeek` hint can also name a week a retry refuses.

**Fix**

Thread the target year into the reader: `bookedCrewDaysForWeek(state, service, week, yearIndex)` and compare `item.dueYearIndex ?? yearIndex` to `yearIndex`; use it in the horizon hint too. Add a regression test with a tight pool and two future-year bookings.

---

## F3 - LOW - Duplicated cancellation constant

**Evidence**

- `CONTRACTOR_CANCELLATION_PCT = 0.25` in `src/farmbench/engine/contractor-capacity.ts:102`.
- `CONTRACTOR_BOOKING_CANCELLATION_PCT = 0.25` in `src/farmbench/engine/coop-system.ts:562`
  with a comment requiring them to stay in sync; its only reader is
  `tests/unit/w4-marketing.test.ts:236`.
- Live penalty math delegates: `coop-system.ts:5`, `:571-572` ->
  `cancellationPenaltyFromCostCents` (`contractor-capacity.ts:472-476`).

**Impact**

Latent drift: a future caller could use the duplicate literal and disagree with settlement.

**Fix**

Delete the duplicate and import the single constant (the init-cycle concern can be solved by moving the constant to a dependency-free module).

---

## F4 - LOW - `bookedCrewDays` in the market view is derived from reputation-adjusted remaining, not the true booked count

**Evidence**

`src/farmbench/tools/registry/machinery.ts:487-491`:
`bookedCrewDays: Math.max(0, Math.round(quote.poolCrewDays * (1 - adjusted / 100)))`,
where `adjusted = reputationAdjustedContractorCapacityPct(drawn, score)`
(`contractor-capacity.ts:440-453`, `:499-514`, factor `0.8 + score/250`).
With score > 50 the reported "booked" days are lower than the actual booked days.

**Impact**

The label promises the booked share; the value conflates bookings with standing. An agent could believe a week has more free days than its bookings imply (though the booking check itself is correct because it caps at physical free days).

**Fix**

Publish `seededBookedCrewDays + agentBookedCrewDays` as `bookedCrewDays` and keep the reputation-adjusted figure in a separate `adjustedRemainingPct` field (the row already has `seededBookedCrewDays`).

---

## What works (no finding)

- The pool is a bounded seeded band, price-independent (`contractor-capacity.ts:121-142`).
- The booking allocator rejects requests beyond the physical remaining pool and caps standing-adjusted capacity at physical free days (`:354-431`, `:385-395`).
- The live path accumulates persisted bookings into the context (`hire-contractor.ts:108-146`, `:544-554`).
- One 25% cancellation rule serves the cancel tool and the lapse path (`machinery.ts:1994-2055`; `coop-system.ts:582-590`).
- Caller-supplied cancellation terms are rejected (`hire-contractor.ts:462-477`).
