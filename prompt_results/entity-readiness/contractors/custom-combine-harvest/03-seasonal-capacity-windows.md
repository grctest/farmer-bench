# 03 — Best and worst time to hire: seasonal capacity windows

## Scope

Verify the peak week 30 / 3-week Gaussian demand curve, the 24 base crew-day pool with its
seeded 0.85–1.15 weekly variation, that the agent can see the booked share before week 30,
that an early booking into a low-share week gives real capacity, and that a late booking
into the starved peak returns `CONTRACTOR_UNAVAILABLE` rather than an invisible queue.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `PEAK_WEEK.combine_harvest = 30` | source-verified | `contractor-capacity.ts#PEAK_WEEK` | PASS |
| `SEASON_SPREAD_WEEKS = 3` | source-verified | `contractor-capacity.ts#SEASON_SPREAD_WEEKS` | PASS |
| `BASE_POOL_CREW_DAYS.combine_harvest = 24` | source-verified | `contractor-capacity.ts#BASE_POOL_CREW_DAYS` | PASS |
| Pool varies 0.85–1.15 per seeded weekly draw | source-verified, runtime-probed | `contractorPoolCrewDays`: `Math.max(1, Math.round(base * (0.85 + 0.3 * draw)))`; probe week 30 = 26, week 27 = 28, week 33 = 21, week 0 = 27 | PASS |
| Booked share is a Gaussian around peak with a 3-week spread | source-verified, runtime-probed | `contractorBookedShare`: `exp(-0.5*((w-peak)/3)^2) * (0.55 + 0.45*noise)`; probe 0 → 0.000, 27 → 0.404, 30 → 0.706, 33 → 0.603 | PASS |
| Booked share grows into the peak, so the crunch is visible before week 30 | source-verified, runtime-probed | same; the 8-week quote strip is published every tick from `firstWeek = floor((day-1)/7)` | PASS |
| Peak-week capacity can starve independent of price | source-verified | `contractorBookedShare` caps at 1.0; `bookContractor` returns `CONTRACTOR_UNAVAILABLE` when `remainingCapacityPct <= 0` or `crewDays > availableCrewDays`; `offeredRateCents` is disclosure-only | PASS |
| A late peak booking fails with `CONTRACTOR_UNAVAILABLE` and a concrete next week | source-verified | `bookContractor` failure branch: `nextAvailableWeek` via `nextWeekWithCapacityFor`; handler wraps a notice naming `get_contractor_market` | PASS |
| Observation exposes the same 8-week surface | source-verified, runtime-probed | probe `discovery.observationCombineWeek0` (8 weeks in `quotes.combineHarvest.weeks`); `observe-views.ts:8272-8304` | PASS |
| Observation capacity agrees with the booking gate when an NPC arena exists | runtime-probed | probe week 0: observation `remainingCapacityPct: 100`, `availableCrewDays: 27`, rate 3500 vs `get_machinery_status` 45.45 / 12 / 5070 | **FAIL — CH-03** |
| Observation capacity reflects immediate-hire marker drawdown | source-verified | `observe-views.ts:8288` builds `bookedCrewDays` only from `contractorBookings` (scheduled rows); `bookedCrewDaysForWeek` (which reads the `hire_contractor_crew` marker) is not called | **FAIL — CH-03** |
| Observation per-booking quote uses the current crop year | source-verified | `observe-views.ts:8124` calls `contractorWeekQuote(seed, service, weekIndex)` without `clock.yearIndex` (defaults to 0) | **FAIL — CH-03** |
| The maturity gate and the capacity window are reconciled | source-verified | immediate: `workWindowBlock` + `field.cropStand.stage !== 'mature'` → `CROP_NOT_MATURE`; booked: `stage !== 'mature'` defers without charge | PASS |

## End-to-end trace

- **Public tool / action / schema**: `get_machinery_status` (phase `*`, order 43, `contractorMarketView(state, seed, 8)` at `machinery.ts:666`); `get_contractor_market` (phase `*`, order 71.9); `get_contractor_rate` (phase `*`, order 38); observation
  `contractor.quotes.combineHarvest`.
- **Registration and availability predicate**: read tools are always available (`phase: '*'`).
- **Handler**: `tools/registry/machinery.ts#contractorMarketView` → `contractorWeekQuote` /
  `contractorAdjustedRemainingPct` / `contractorAvailableCrewDays`; observation path
  `engine/observe-views.ts` `harvestWeeks` block.
- **Engine mutation**: none (pure reads).
- **Scheduler / Night caller**: no direct caller; the values feed `bookContractor` in
  `hire-contractor.ts` and `contractorContext` in the same module.
- **Persisted state and invariants**: reads seeded RNG coordinates
  (`uniform(seed, 'contractors', yearIndex*365 + weekIndex*7, ...)`) and the persisted
  `scheduled` bookings plus `programsState.funds['hire_contractor_crew:…']` markers.
- **Observation / alert**: `observe.alerts` names `CONTRACTOR_UNAVAILABLE → get_contractor_market`
  (`observe-alerts.ts:5568`); the 8-week quote strip is `contractor.quotes.combineHarvest`.
- **Ledger / NAV settlement**: none for reads; booking settlement charges the locked cost.
- **Source symbols**: `contractor-capacity.ts#contractorPoolCrewDays`, `#contractorBookedShare`,
  `#contractorRemainingCapacityPct`, `#contractorWeekQuote`, `#contractorAdjustedRemainingPct`,
  `#contractorAvailableCrewDays`, `#nextWeekWithCapacity`, `#nextWeekWithCapacityFor`,
  `hire-contractor.ts#bookedCrewDaysForWeek`, `#contractorContext`,
  `observe-views.ts` `harvestWeeks`.

## Stage verdict

**Partially functional.** The seasonal pool, booked-share curve and peak starvation behaviour
are present and price-immune; the agent can see the booked share before the peak. The
observation capacity surface nevertheless disagrees with the live booking gate whenever an
NPC arena or an immediate hire marker exists (`CH-03`), which is exactly the "worst week"
decision this stage is about.

## Findings

- `CH-03` (Medium) — observation capacity ignores NPC arena share, immediate-hire markers
  and the per-booking `yearIndex`.
- `CH-04` (Medium) — `get_shared_market` reports two disagreeing capacities in one response.
