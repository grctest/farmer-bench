# Stage 3 — Context feed

## Question

Does `contractorContext` accumulate prior bookings' drawdown and hand it to `bookContractor` on the live tool path?

## Intended contract (docs)

`lat.md/machinery-labor.md#Contractor capacity` (45–47) names `bookContractor`, `applyContractorBookings` and `reputationAdjustedContractorCapacityPct` as the capacity path. `lat.md/simulation.md#Tick ordering` (13–17) requires one canonical choke point for state transitions; `lat.md/state-seams.md#Field and records` (9–11) places scheduled records in the daily operational state. The prompt specifically suspects this seam: the claim is that drawdown accumulation, not a stale pointer, is what should bound bookings.

## What works

- The wiring exists and is live. `src/farmbench/tools/registry/machinery.ts#bookedCrewDaysForWeek:68-82` filters `state.scheduled` for `kind === 'contractor_booking'` with `productId === service` and `Math.floor((dueDay - 1) / 7) === weekIndex`, summing `quantity`. `#contractorContext:84-94` wraps that with `getCounterpartyReputation(state, 'contractor').score`.
- Both `hire_contractor` branches spread it into the engine: `machinery.ts:1011-1017` (spec'd future booking) and `machinery.ts:1112-1118` (immediate). The downstream chain is `bookContractor:265-318` → `contractorAdjustedRemainingPct:327-340` → `applyContractorBookings:366-378` + `reputationAdjustedContractorCapacityPct:385-400`.
- The fixed-seed evidence matches the pure model: probe 2's B1/B2/B3 reported `remainingCapacityPct` 100 → 90.91 → 81.82, and its recomputation from `drawn = 1, 2, 3` gave exactly 90.91 / 81.82 / 72.73. Reputation at neutral 50 yields factor `0.8 + 50/250 = 1.0`, so capacity is not silently scaled.

## What is broken or missing for an AI agent

- **The accumulator only sees one of two booking paths.** `bookedCrewDaysForWeek` reads `state.scheduled`, but the immediate branch of `hire_contractor` (`machinery.ts:1110-1342`) never appends a `contractor_booking` item. Probe 2 performed four immediate `combine_harvest` hires of 4 crew days each; `drawn` stayed at 1 (the one spec'd booking), and the market still reported `bookedCrewDays: 0`. The context feed is therefore incomplete on the most direct tool path (see stage 5).
- **The feed is invisible to the observation and market tools.** `get_contractor_market` (`machinery.ts:769-799`) and `get_competitors` (`advanced-systems.ts:1694-1697`) both skip `contractorContext`; only `get_machinery_status` (`machinery.ts:165-168`) and `bookContractor` itself use it. An agent cannot reconcile the number the booking tool charges against the number the market tool shows.
- **The feed is keyed by service, not by a shared weekly resource.** `productId === service` in `bookedCrewDaysForWeek` means two enterprises using different contractor services do not share a drawdown (see stage 6). There is no state object representing "the shared crew-day pool"; the feed is reconstructed from scheduled-item metadata on every call.
- **Cancelled and unused bookings are indistinguishable to the feed until an explicit cancel.** A booking whose window has passed is still counted: probe 4 slept to day 26 past a dueDay-15 booking and `bookedCrewDaysForWeek` still saw 4 crew days (pure adjusted 63.64%), so stale capacity is never released without manual cancellation.

## Fix

1. Persist an explicit shared pool record keyed by `(weekIndex, service)` (or `(weekIndex,)` if cross-enterprise sharing is intended) and make `contractorContext` read from it; write it on *every* successful `bookContractor` call, including the immediate path.
2. Expire or settle a booking at its `dueDay`/`endDay` so `bookedCrewDaysForWeek` stops counting a stale window (see stage 8).
3. Route `get_contractor_market`, `get_machinery_status`, `get_competitors`, and `buildObservation` through this one helper so all agent-visible views agree with the booking check.

## Evidence citations

`src/farmbench/tools/registry/machinery.ts#bookedCrewDaysForWeek:68-82`, `#contractorContext:84-94`, `#hire_contractor:1011-1017` and `:1112-1118`; `src/farmbench/engine/contractor-capacity.ts#bookContractor:265-318`, `#contractorAdjustedRemainingPct:327-340`, `#applyContractorBookings:366-378`, `#reputationAdjustedContractorCapacityPct:385-400`; `--seed 1` probe fields `bookingSequence`, `reconciliation`, `afterAllBookings`, `immediate.afterDrawn`, `probe4.afterSleep.scheduledBookings`.
