# Findings and fixes

Ranked by severity. All source-verified; no runtime probe was run (runtime not re-probed).

## SRC-M1 (Medium) — next-year bookings reconcile against the current-year pool

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/machinery/hire-contractor.ts:105-132` (`bookedCrewDaysForWeek`), used by `hire_contractor` at `:536-547` and `:701-710`.
- **Why:** The function filters `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex`. A booking for next year is stored with `dueYearIndex = clock.yearIndex + 1` (`:487-490`) and priced against next year's seeded pool (`:543`, `contractorPoolCrewDays` keys on `yearIndex`), but its drawdown is excluded from the check (and current-year bookings are included). Repeated next-year bookings in one week can therefore oversubscribe next year's pool, while a busy current year can wrongly refuse a next-year booking.
- **Exact fix:** Thread the booking's `yearIndex` into `bookedCrewDaysForWeek(state, service, weekIndex, yearIndex)` and filter on that year, so the drawdown and the pool always share one year key. Update `contractorContext` to accept/pass `yearIndex`.
- **Regression scenario:**
  - Positive: two next-year bookings in the same week sum against the next-year pool and the second is refused once the pool is exhausted.
  - Negative: a heavy current-year week does not reduce next-year availability for the same week number.
- **Re-verified:** `bookedCrewDaysForWeek` filters on `state.clock.yearIndex`
  (`src/farmbench/tools/registry/machinery/hire-contractor.ts:105-132`, filter
  at `:115`) while the future-window branch books against
  `bookingYearIndex` (`:486-490, 536-547`) and the pool keys on that year
  (`src/farmbench/engine/contractor-capacity.ts:121-142, 380-391`)
  (source-verified).
- **Fix assessment:** valid as written, but the caller sweep is wider than the
  finding says: `contractorContext` is also called by `contractorMarketView`
  (`src/farmbench/tools/registry/machinery.ts:470-473`), the tiling quote
  (`hire-contractor.ts:146-161`), the horizon hint (`:493-510`) and
  `nextAvailableWeekForService` (`:163-188`). All must pass the booking's
  `yearIndex` or the same mismatch persists in the quote/hint paths. Positive
  regression addendum: the market view for a next-year week shows the same
  remaining capacity as the booking gate.

## SRC-L1 (Low) — the 25% cancellation rate is duplicated

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts:102` (`CONTRACTOR_CANCELLATION_PCT`) and `src/farmbench/engine/coop-system.ts:558` (`CONTRACTOR_BOOKING_CANCELLATION_PCT`).
- **Why:** Two literals encode the same published term, kept equal only by a comment ("literal avoids an initialization cycle"). A future edit to one silently desynchronizes the disclosed penalty from the settled penalty.
- **Exact fix:** Move the constant to a dependency-free module both can import, or assert equality at module load and fail the build if they diverge.
- **Regression scenario:**
  - Positive: changing the rate in one place changes both the booking preview (`hire-contractor.ts:693-695`) and the forfeiture (`coop-system.ts:584-586`).
  - Negative: if the two values disagree, a startup assertion throws instead of settling a different rate than was disclosed.
- **Re-verified:** `CONTRACTOR_CANCELLATION_PCT = 0.25`
  (`src/farmbench/engine/contractor-capacity.ts:102`) and
  `CONTRACTOR_BOOKING_CANCELLATION_PCT = 0.25`
  (`src/farmbench/engine/coop-system.ts:557-558`) with the sync comment;
  forfeiture at `coop-system.ts:578-635` (source-verified). Fix assessment:
  valid as written.

## SRC-L2 (Low) — per-booking remaining capacity in observation ignores other bookings

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views.ts:3734-3745`.
- **Why:** The per-booking `remainingCapacityPct` calls `contractorAdjustedRemainingPct(..., { bookedCrewDays: item.quantity ?? 0, contractorScore })`, counting only that one item's crew-days. With several bookings in the same week the figure overstates availability relative to the market view, which uses the full weekly drawdown (`machinery.ts:470-473`). The agent can see two different remaining capacities for the same week.
- **Exact fix:** Sum all overlapping bookings for the service/week (reuse `bookedCrewDaysForWeek`) before calling `contractorAdjustedRemainingPct`.
- **Regression scenario:**
  - Positive: the per-booking view equals the market view's `remainingCapacityPct` for the same service/week.
  - Negative: adding a second booking lowers the displayed remaining capacity.
- **Re-verified:** `src/farmbench/engine/observe-views.ts:3734-3745` passes only
  `item.quantity` as `bookedCrewDays`, while the market view passes the summed
  context (`src/farmbench/tools/registry/machinery.ts:461-495`)
  (source-verified).
- **Fix assessment:** needs improvement. `bookedCrewDaysForWeek` is private to
  `hire-contractor.ts`, so the reuse requires exporting it (or moving it beside
  `contractorContext`). The observation also derives the week from `dueDay` and
  ignores `dueYearIndex` (`observe-views.ts:3717`), so the same fix must pass
  the booking's year into the quote to agree with SRC-M1's corrected gate.
  Negative regression addendum: a next-year booking is shown against the
  next-year pool, not the current one.

## New findings (enhancement pass)

## NEW-01: Multi-week contractor booking is validated only against its first week (Medium, source-verified)

- **Evidence class:** source-verified
- **File/symbol:** future-window branch of `hire_contractor`
  (`src/farmbench/tools/registry/machinery/hire-contractor.ts:486-547`);
  `bookContractor` (`src/farmbench/engine/contractor-capacity.ts:354-431`);
  per-week distribution (`hire-contractor.ts:121-130`).
- **Why:** a booking with `startDay`/`endDay` spanning several weeks stores the
  whole `crewDays` on one scheduled item, but `bookContractor` is called once
  with `weekIndex: startWeek` and checks only that week's pool against the full
  request. `bookedCrewDaysForWeek` later spreads the item's crew-days across
  every overlapped week (`:121-130`), so later weeks can be committed beyond
  their own pool without ever being checked. Same-year repeated bookings are
  bounded per week (stage 5), but one multi-week booking is not.
- **Exact fix:** validate each covered week before accepting: compute
  `firstWeek..lastWeek`, the per-week share from `:121-130`, and require
  `bookContractor` (or an equivalent per-week capacity check) to pass for every
  week; refuse with the offending week in `data` and write no scheduled item.
- **Regression scenario:**
  - Positive: with week `w+1` nearly full, a two-week booking that fits week
    `w` but not `w+1` is refused and no booking is persisted.
  - Negative: a two-week booking that fits both weeks succeeds, and each week's
    remaining capacity drops by its distributed share.

## Enhancement pass summary

- SRC-M1: Confirmed; fix valid but needs a wider caller sweep
  (`contractorContext` consumers).
- SRC-L1: Confirmed; fix valid as written.
- SRC-L2: Confirmed; fix needs improvement (shared helper + year key).
- NEW-01: New Medium finding (multi-week booking checks only the first week).
- Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new.
- Evidence classes: 4 source-verified; 0 committed-artifact, 0 runtime-probed,
  0 historical; 0 superseded, 0 needs-runtime.
