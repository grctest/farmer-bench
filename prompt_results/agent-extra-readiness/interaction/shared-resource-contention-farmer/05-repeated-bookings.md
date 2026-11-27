# Stage 5 — Repeated bookings

## Question

If the agent books the same week again, are additional bookings bounded by the remaining pool rather than oversubscribing it?

## Intended contract (docs)

`lat.md/machinery-labor.md#Contractor capacity` (45–47) says crew capacity is bounded and priced; the source header of `contractor-capacity.ts` (1–9) states a fully booked pool returns `CONTRACTOR_UNAVAILABLE` "regardless of the offer". `lat.md/tool-domains.md#Result codes` (19–23) requires the rejection to map to a stable `rejected` status.

## What works

- The **spec'd (`startDay`/`bookOnly`) path is genuinely bounded**. Probe 2, using unique `callId`s so each call was a fresh state mutation, booked tiling week 2 three times: `remainingCapacityPct` 100 → 90.91 → 81.82, and booked IDs `CONTRACTOR-tiling-15-1/-2/-3` with `drawnAfter` 1 → 2 → 3. A fourth 4-crew-day request after `drawn = 3` (pool 11, available 8) succeeded and raised `drawn` to 7; the *next* 4-crew-day request returned `CONTRACTOR_UNAVAILABLE` because only 3 crew days remained, with a balanced `contractor_expense`/`cash` rejection rather than a silent success. That is a real, state-derived bound with `bookContractor` rejecting rather than shrinking.

## What is broken or missing for an AI agent

- **The immediate-hire path bypasses the pool entirely.** `src/farmbench/tools/registry/machinery.ts#hire_contractor:1110-1342` is the branch taken when neither `startDay` nor `bookOnly` is supplied. It does call `bookContractor({... ...contractorContext(...)})` at `:1112-1118`, but on success it posts cash (`:1235-1247`), appends a `complete` work order (`:1287-1320`) and adjusts reputation — it never appends a `contractor_booking` scheduled item. Consequently `bookedCrewDaysForWeek:68-82` never sees it.
- **Probe evidence of unbounded same-week immediate bookings.** Probe 2 issued four immediate `combine_harvest` hires on `F-001` (40 acres → `crewDays: 4` each, 16 crew days total) against a 21-day pool. All four returned `OK` with `effect: "recorded"`; `immediate.afterDrawn` stayed at 1 (the single spec'd booking), `afterMarketDrawn: 0`, and `afterStatusAdjustedCurrentWeek: 100`. No call was ever rejected, even though 16 + 1 crew days would exceed 21 only if the immediate days were counted at all — and they are not counted, so the pool can be consumed without limit by repeating this call.
- **The agent has no signal that two paths have different accounting.** Both paths are reached through the same tool name `hire_contractor`; only the presence of `startDay`/`bookOnly` changes behavior. The tool description (`machinery.ts:810-812`) advertises both but does not say that immediate hires are not capacity-checked against prior bookings.
- **The failure hint can point back at the exhausted week.** `contractor-capacity.ts:301-317` builds `remainingByWeek` from raw `contractorWeekQuote` values, ignoring the `bookedCrewDays` passed into `bookContractor`. Probe 2's rejected week-2 request returned `nextAvailableWeek: 2` — the same week that just rejected it. This is the stale-availability pointer the persona was warned not to assume away; it is live in the failure branch even though the success branch is correctly bounded.

## Fix

1. On the immediate branch, persist the same `contractor_booking` scheduled item (with `dueDay = state.clock.day`, `quantity = crewDays`, `productId = service`) before returning, so the context feed counts it and the next call is bounded. Alternatively, debit an explicit shared-pool state record rather than reconstructing drawdown from scheduled items.
2. Compute `nextAvailableWeek` from adjusted quotes that include `options.bookedCrewDays` and `options.contractorScore`, not from raw `contractorWeekQuote`.
3. Add a `--seed 1` regression that fires N immediate hires in one week and asserts `CONTRACTOR_UNAVAILABLE` once the sum of crew days reaches the pool.

## Evidence citations

`src/farmbench/tools/registry/machinery.ts#hire_contractor:934-1108` (spec'd) and `:1110-1342` (immediate), `#bookedCrewDaysForWeek:68-82`; `src/farmbench/engine/contractor-capacity.ts#bookContractor:283-318`, failure branch `:301-317`; `--seed 1` probe fields `bookingSequence`, `oversubscribe`, `immediate.calls`, `immediate.afterDrawn`, `probe3.exhaustion`.
