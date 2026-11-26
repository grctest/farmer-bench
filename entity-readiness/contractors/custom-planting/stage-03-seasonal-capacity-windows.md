# Stage 3 — Best and worst time to hire: seasonal capacity windows (§3.3)

**Stage verdict: Partially functional. The seeded pool/booked-share math is source-verified; visibility of the farm-adjusted share and a slot that satisfies both capacity and soil temperature is incomplete. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| Peak week 6, spread 3 weeks | `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK` (47), `#SEASON_SPREAD_WEEKS` (52), `#contractorBookedShare` (115–136) | source-verified | Effective | pass |
| Booked share is a seeded Gaussian `exp(-0.5 z²) × (0.55 + 0.45·noise)` clamped `[0,1]` | `contractor-capacity.ts#contractorBookedShare` (123–135) | source-verified | Effective | pass |
| Pool = 30 × (0.85 + 0.3·draw), i.e. 0.85–1.15 | `contractor-capacity.ts#contractorPoolCrewDays` (90–107, line 106) | source-verified | Effective | pass |
| Booked share visible before committing | `machinery.ts#get_machinery_status` (206–233) publishes `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `nextAvailableWeek`; `machinery.ts#get_contractor_market` (856–868) publishes `weeks` | source-verified | Observable | partial: `get_contractor_market` is unadjusted (CP-08) |
| Peak exhaustion returns `CONTRACTOR_UNAVAILABLE` | `contractor-capacity.ts#bookContractor` (278–300 fail at 301–317); `machinery.ts#hire_contractor` (1100–1109, 1201–1210); `src/farmbench/tools/tool-codes.ts` (184) | source-verified | Executed / Observable | pass |
| `nextAvailableWeek` points 9 weeks ahead from a full week | `contractor-capacity.ts#bookContractor` (303–311, loop `week <= weekIndex + 8`), `#nextWeekWithCapacity` (177–188) | source-verified | Observable | partial: candidate weeks ignore reputation adjustment (CP-10) |
| Too early: cold soil / crusting / stand kill live in enabling tool | `registry-work-order-planting.ts#createPlantingWorkOrder` (913–944 `COLD_SEEDBED_ZERO_YIELD`, 962–1003 `FROST_RISK`); `src/farmbench/engine/timing-curves.ts#soilTemperatureGate` (179–190), `#crustingStandFactor`, `#frostKillFactor`; `src/farmbench/engine/varieties.ts#germinationFactor` (271–285) | source-verified | Effective | pass for `plant_field` |
| Too late: lost GDD, voided coverage, lower ceiling | `crop-completion.ts#applyPlantCompletion` (490–514, `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR`); `timing-curves.ts#PLANTING_SLOPES`, `#finalPlantingCoverage`; `crops.md#Planting timing and weather losses` (committed design artifact) | source-verified + committed-artifact | Effective | pass |
| 9-week scan can find a slot satisfying capacity **and** soil-temperature gate | No code jointly scans weeks against both `contractorWeekQuote` and `soilTemperatureGate`; `nextWeekWithCapacity` only tests capacity (`contractor-capacity.ts` 184–187) | source-verified | Effective / Observable | **fail (CP-09/CP-10)**: agent must cross-reference `get_weather`/field soil data itself |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (phase `*`) returns `contractor.{weekIndex, quotes[8]}`; `get_contractor_market` (phase `*`) returns `{firstWeek, weekCount:8, quotes, contractorScore, cancellationPct}`; `hire_contractor` (phase `M/A/E`) accepts `startDay`/`start_day` 1–365 (`machinery.ts` 1033–1046). Schemas are closed generated fallbacks (`input-schema-fallbacks.ts#fallbackArgKeysFor` 574–590).
- **Registration / availability predicate.** `machinery.ts#machineryToolEntries` orders 43, 71.9, 72; `registry.ts#availableToolsForState` (498–517) hides only `hire_contractor` when external labour is off; both reads stay visible at Night.
- **Handler.** `machinery.ts#get_machinery_status.invoke` (190–304) computes `remainingByWeek` over 8 offsets with `contractorAdjustedRemainingPct` (214–217) and `nextWeekWithCapacity` (219–231). `machinery.ts#get_contractor_market.invoke` (851–883) computes raw quotes only.
- **Engine mutation.** None for reads. Booking calls `contractor-capacity.ts#bookContractor` (1093–1099 / 1194–1200), which calls `contractorWeekQuote` (229–256), `contractorAdjustedRemainingPct` (327–340) and `contractorRate` (`commercial-helpers.ts` 8–18).
- **Scheduler / Night caller.** No scheduler caller for the capacity curve; the Night consumer is `settleDueContractorBookings` via `labor-system.ts#runNightDomainPasses` (606–611) — relevant once a slot is booked.
- **Persisted state + invariants.** Pool/share are pure functions of `(seed, service, weekIndex)` and are **not** stored; only `state.scheduled` bookings persist (`machinery.ts` 1149–1159). `bookedCrewDaysForWeek` (105–118) derives drawdown from bookings but ignores `dueYearIndex` (CP-11).
- **Observation / alert.** Quotes/rates/next week are observable through the two tools, not through `buildObservation` (`observe.ts#Observation.contractor` 1503–1513 has only bookings + NPC capacity). Soil temperature is in per-field observations (`observe-views.ts` 1284, `observe.ts` 514).
- **Ledger / NAV settlement.** No cost at quote time; `machinery.ts#hire_contractor` booked branch posts no ledger (1016–1190). Cost posts at Night (stage 9).
- **Exact source symbols.** `contractor-capacity.ts#contractorPoolCrewDays`, `#contractorBookedShare`, `#contractorWeekQuote`, `#nextWeekWithCapacity`, `#bookContractor`; `machinery.ts#get_machinery_status`, `#get_contractor_market`, `#contractorContext`; `registry-work-order-planting.ts#createPlantingWorkOrder`; `timing-curves.ts#soilTemperatureGate`.

## Findings

CP-08 (adjusted vs raw quote views), CP-09 (no combined capacity + soil-temp scan or deadline alert), CP-10 (`nextAvailableWeek` ignores reputation), CP-11 (year-blind drawdown). Runtime not re-probed.
