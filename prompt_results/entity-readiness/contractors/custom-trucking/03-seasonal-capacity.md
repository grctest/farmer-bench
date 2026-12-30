# Stage 03 — Best and worst time to hire: seasonal capacity windows

**Status:** Pass (source-verified). **Evidence class:** source-verified.

## Intent

- `contractorPoolCrewDays` seeds 50 base crew-days × 0.85–1.15 per week.
- `contractorBookedShare` draws neighbouring-farm demand as a Gaussian around
  peak week 31 with a 3-week spread.
- Booked share must be visible before committing; a 9-week (here 8-week)
  scan must find a workable slot; peak exhaustion returns
  `CONTRACTOR_UNAVAILABLE`, not a silent queue.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Pool base 50 | `BASE_POOL_CREW_DAYS.trucking === 50` | source-verified |
| Pool variation | `Math.max(1, Math.round(base * (0.85 + 0.3 * draw)))` → 0.85..1.15 — `contractorPoolCrewDays` | source-verified |
| Per-service seed key | draw addresses `service` via `rngPhaseCoordinate(... service ...)` and `yearIndex*365 + weekIndex*7` — `contractorPoolCrewDays` | source-verified |
| Gaussian share | `seasonal = exp(-0.5 * ((week - PEAK_WEEK[service]) / SEASON_SPREAD_WEEKS)^2)`; `booked = seasonal * (0.55 + 0.45 * noise)` clamped 0..1 — `contractorBookedShare` | source-verified |
| Peak week 31 | `PEAK_WEEK.trucking === 31` | source-verified |
| Spread 3 | `SEASON_SPREAD_WEEKS === 3` | source-verified |
| Booked share visible | `contractorWeekQuote` returns `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `index`; both read tools publish it | source-verified |
| 8-week quote surface | `contractorMarketView(state, seed, 8)` and `quoteWeeksFor` `length: 8` — `machinery.ts`, `observe-views.ts` | source-verified |
| 9-week scan (prompt premise) | **Not present**: scan is 8 weeks (`candidateQuotes` length 8; `nextAvailableWeekForService` offsets `0..7`; horizon gate `+7`) — finding F-01 | source-verified |
| Peak exhaustion code | `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek}`; handler wraps with `withContractorRefusalNotice` | source-verified |
| No silent queue | No scheduled item is created on refusal; state is unchanged except the refusal notice | source-verified |

## Complete trace (stage 03)

- **Public tool / action** — `get_contractor_market` (8-week block per service),
  `get_machinery_status` (`data.contractor.quotes`), `get_shared_market`
  (`data.contractor.weeks`, `data.contractorCapacity`, `contractorSource`),
  `hire_contractor` (reads the same quote).
- **Schema** — see stage 01.
- **Availability** — read tools are `phase: '*'`; hire is `M/A/E` and gated by
  `externalLaborAllowed`.
- **Handler** — `contractorMarketView` / `sharedMarketReport`;
  `hireContractorToolEntry.tool.invoke` calls `contractorWeekQuote` and
  `bookContractor`; on failure builds `nextAvailableWeek` from
  `nextAvailableWeekForService` (8-week loop).
- **Engine mutation** — none for quotes; `contractorWeekQuote` is pure.
  On refusal, only a notice is appended (`withContractorRefusalNotice`).
- **Scheduler/Night** — none.
- **Persisted state / invariants** — no state written on refusal; scheduled
  items unaffected. `assertScheduledItems` validates any booking that exists.
- **Observation / alert** — `buildObservation` republishes the 8-week `trucking`
  quote strip with `bookedCrewDays` including this farm's bookings,
  `remainingCapacityPct` and `quotedRateCents`, and a `nextAvailableWeek`.
- **Ledger / NAV** — no ledger entry on refusal.
- **Exact source symbols** — `contractorPoolCrewDays`, `contractorBookedShare`,
  `contractorRemainingCapacityPct`, `contractorWeekQuote`, `bookContractor`,
  `nextWeekWithCapacityFor`, `nextWeekWithCapacity`,
  `nextAvailableWeekForService`, `contractorMarketView`, `sharedMarketReport`.

## Notes / defect

- F-01 (Low): the prompt describes a "9-week-ahead booking scan" but the code,
  docs and all reads implement an 8-week horizon. This is internally consistent
  (the quote surface is 8 weeks) and causes no runtime failure; it is a prompt
  premise drift, not a state bug.
- `get_shared_market`'s `contractorCapacity` rows do not include the
  NPC-arena `npcBookedSharePct` adjustment while its detailed `serviceWeeks`
  block does; in an NPC-arena run the summary row can show more capacity than
  the detailed block. This is a documented pre-existing observation nuance
  (medium-low); it does not change the authoritative `hire_contractor` gate.
