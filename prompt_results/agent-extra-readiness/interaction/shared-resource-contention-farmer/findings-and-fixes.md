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

## SRC-L1 (Low) — the 25% cancellation rate is duplicated

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts:102` (`CONTRACTOR_CANCELLATION_PCT`) and `src/farmbench/engine/coop-system.ts:558` (`CONTRACTOR_BOOKING_CANCELLATION_PCT`).
- **Why:** Two literals encode the same published term, kept equal only by a comment ("literal avoids an initialization cycle"). A future edit to one silently desynchronizes the disclosed penalty from the settled penalty.
- **Exact fix:** Move the constant to a dependency-free module both can import, or assert equality at module load and fail the build if they diverge.
- **Regression scenario:**
  - Positive: changing the rate in one place changes both the booking preview (`hire-contractor.ts:693-695`) and the forfeiture (`coop-system.ts:584-586`).
  - Negative: if the two values disagree, a startup assertion throws instead of settling a different rate than was disclosed.

## SRC-L2 (Low) — per-booking remaining capacity in observation ignores other bookings

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views.ts:3734-3745`.
- **Why:** The per-booking `remainingCapacityPct` calls `contractorAdjustedRemainingPct(..., { bookedCrewDays: item.quantity ?? 0, contractorScore })`, counting only that one item's crew-days. With several bookings in the same week the figure overstates availability relative to the market view, which uses the full weekly drawdown (`machinery.ts:470-473`). The agent can see two different remaining capacities for the same week.
- **Exact fix:** Sum all overlapping bookings for the service/week (reuse `bookedCrewDaysForWeek`) before calling `contractorAdjustedRemainingPct`.
- **Regression scenario:**
  - Positive: the per-booking view equals the market view's `remainingCapacityPct` for the same service/week.
  - Negative: adding a second booking lowers the displayed remaining capacity.
