# Stage 6 — Cross-week booking

## Question

When the agent books a later week, is each week's pool tracked independently, with no stale availability freeing committed days — and do two enterprises drawing in the same week share one pool?

## Intended contract (docs)

The audit prompt states the lens: "contractor bookings across enterprises respect a shared weekly crew-day pool". `lat.md/machinery-labor.md#Contractor capacity` (43–47) describes a capacity-bounded custom-work market; `lat.md/scheduler.md#Capacity` (25–29) requires capacity to be bound to resources rather than invented. `lat.md/core-primitives.md#Calendar` (25–29) fixes the 365-day/phase coordinate system the week index is derived from.

## What works

- **Weeks are independent.** Probe 2's `tiling` week 2 pool is 11 crew days and week 4 pool is 13, from `contractorPoolCrewDays('1','tiling',2)` and `(...,4)`. B1–B3 drew 3 of week 2; B5 booked week 4 and drew 1 there, leaving week 2 at 3 (`drawn: {tilingW2:3, combineW2:1, tilingW4:1}`). The pure recomputation confirmed 90.91% / 81.82% / 72.73% for W2 and 92.31% for W4. No booked day migrated between weeks.
- **The week key is consistent between writer and reader.** `hire_contractor` computes `startWeek = Math.floor((startDay - 1) / 7)` at `machinery.ts:1009`, stores `dueDay: startDay` at `:1069`, and `bookedCrewDaysForWeek` recomputes `Math.floor((dueDay - 1) / 7)` at `machinery.ts:79`. Probe 2's B5 (`startDay: 29` → week 4) was counted in `drawnTilingW4`, not W2.
- **A cancellation frees only its own week's days.** Probe 2 cancelled the tiling W2 and combine W2 bookings; each was removed from `state.scheduled` and the corresponding ledger posted (see stage 7), so the drawdown helper would release exactly those days.

## What is broken or missing for an AI agent

- **There is no single pool shared across enterprises/services.** `contractor-capacity.ts#BASE_POOL_CREW_DAYS:55-65` assigns a separate base pool per `ContractorService`, and `bookedCrewDaysForWeek:74-81` filters `productId === service`. Probe 2: after three tiling W2 bookings had drawn 3/11, booking `combine_harvest` in the *same* W2 reported `remainingCapacityPct: 100` and drew from its own 21-day pool (`drawnCombineW2: 1`). Two enterprises using different contractor services do not contend for a shared weekly resource at all; the lens's headline guarantee holds only within one service.
- **The market tool hides even the per-service week partition.** `get_contractor_market` lists eight weeks per service but always reports the raw NPC quote (stage 2), so the agent cannot tell which service week has room after its own bookings. Probe 3's exhaustion case showed the market still at `remainingCapacityPct: 100` for the week that just rejected a booking.
- **Stale bookings are never released by time.** The week key survives past the window: probe 4 slept from day 1 to day 26 and the dueDay-15 booking remained in `state.scheduled` with `quantity: 4`; the pure adjusted availability for W2 was still 63.64%. "No stale availability freeing committed days" is true in the sense that committed days stay committed, but the converse also holds — completed days are never freed without an explicit cancel call.

## Fix

1. Decide and document the pool scope. If cross-enterprise contention is intended, key the pool by `weekIndex` only (with a single `BASE_POOL_CREW_DAYS` for the week) and key `bookedCrewDaysForWeek` by week alone; if per-service pools are intended, correct `lat.md/machinery-labor.md#Contractor capacity` and the audit prompt to say so, and stop describing a single shared pool.
2. Add an end-of-window settlement that removes or marks completed `contractor_booking` items at `endDay`/`dueDay` so future availability is not permanently pinned by a stale record.
3. Expose per-week adjusted availability in `get_contractor_market` so cross-week planning uses the same numbers the booking check uses.

## Evidence citations

`src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS:55-65`, `#contractorPoolCrewDays:90-107`; `src/farmbench/tools/registry/machinery.ts#bookedCrewDaysForWeek:68-82`, `#hire_contractor:1009`, `:1067-1076`; `--seed 1` probe fields `baseline.purePool.tiling_w2` / `tiling_w4`, `reconciliation`, `bookingSequence[3..4]`, `afterAllBookings.drawn`, `probe4.afterSleep`.
