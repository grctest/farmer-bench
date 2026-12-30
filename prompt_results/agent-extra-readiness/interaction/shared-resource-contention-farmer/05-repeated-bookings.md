# 05 — Repeated bookings

**Question.** When the same week is booked again, are additional bookings bounded by the
remaining shared pool rather than oversubscribing it?

## What works

- Every `hire_contractor` call passes the current week's accumulated
  `bookedCrewDaysForWeek` into `contractorAvailableCrewDays` (`hire-contractor.ts:590-642`)
  and refuses when `neededCrewDays > availableCrewDays`.
- Seed-1 contention evidence (`probe-02`):
  - `till` week 0 baseline: pool 26, seeded 4, `availableCrewDays: 9`.
  - Immediate hire on F-001 (40 acres = 4 crew-days), booked window on F-003 (35 acres =
    4 crew-days), booked window on F-001 (40 acres = 4 crew-days) → market week 0 becomes
    `bookedCrewDays: 16`, `availableCrewDays: 4`.
  - A further 80-acre F-002 booking (8 crew-days) is refused with
    `CONTRACTOR_UNAVAILABLE`, `neededCrewDays: 8`, `availableCrewDays: 4`; the booked count
    is unchanged at 16.
- The shared pool is shared across field enterprises without a per-field carve-out:
  F-001 (home crop block), F-002 (leased 80 acres), and F-003 (leased 35 acres) all draw
  week-0 `till` capacity from the same counter. `bookedCrewDaysForWeek` has no enterprise
  key; the contention is real.
- `lat.md/machinery-labor.md#Contractor capacity` anti-exploit holds: `bookContractor`
  refuses an offered rate that cannot create crews (offered rate never changes availability).

## What is broken or missing for an AI agent

1. **Weekly exclusivity leaks when a booking settles.** Settled bookings are removed from
   `state.scheduled` (`settleDueContractorBookings`, `src/farmbench/engine/coop-system.ts:1208`,
   filters the item after charging), and `bookedCrewDaysForWeek`
   (`hire-contractor.ts:119-161`) counts only live scheduled items and immediate markers.
   It writes no durable consumed marker for a settled scheduled booking. Result (`probe-03`):
   after a 4-crew-day `till` booking for day 3 settled on the day-3 Night tick, week 0's
   market booked count fell from `8` back to `4` (seeded only) and `availableCrewDays` rose
   from `7` to `9`; a fresh same-week booking for day 5 then succeeded for another 4 crew
   days. The 26-crew-day regional pool was therefore consumed as "open bookings" rather than
   a weekly cap — sequential same-week bookings can exceed the written weekly quota.
2. **The per-week pre-check is stricter than the pure gate for tall requests.** For a
   single-week window the tool refuses 8 crew-days against 6 available (correct), but the
   pure `bookContractor` accepts it because `contractorContext`'s `npcBookedSharePct` is
   dropped (stage 3). Two different answers for the same state.
3. **The misleading refusal reason.** As in stage 4, even for one-week requests the refusal
   text says "multi-week booking window exceeds capacity in a later week" (`probe-02`).

## How to fix

- At settlement (successful use) in `settleDueContractorBookings`, persist a consumption
  marker keyed `hire_contractor_crew:${yearIndex}:${weekIndex}:${service}` (the same marker
  immediate hires already write at `hire-contractor.ts:1483`) so `bookedCrewDaysForWeek`
  keeps counting the crew-days the crew actually worked. Do **not** write it on cancellation
  or forfeiture, because unused capacity should be released.
- Alternatively key a weekly ledger in `programsState.funds` and have both immediate hires,
  settled bookings and accepted custom jobs write it; then `bookedCrewDaysForWeek` reads it
  as the single source. Add an invariant that the combined draw never exceeds the pool.
- Unify the pure gate with the tool pre-check (accept the full `ContractorCapacityContext`
  including `npcBookedSharePct` in `bookContractor`) and pass per-week crew-days.
- Add a regression test: two same-week bookings separated by a Night settlement must not
  exceed the weekly pool.
