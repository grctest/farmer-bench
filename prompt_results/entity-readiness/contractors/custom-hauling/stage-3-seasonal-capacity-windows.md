# Stage 3 — Best and worst time to hire: seasonal capacity windows

**Stage verdict: Partially functional.** The seeded 60-crew-day pool and week-31 Gaussian share are live and visible through both quote tools; a 9-week next-available check exists. But the get-contractor-market view uses raw rather than reputation/own-booking-adjusted capacity, so the visible "best slot" can disagree with the bookable slot (CH-05). Evidence labels: **source-verified** for code rows, **committed-artifact** for design intent; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| Peak week 31 / 3-week spread Gaussian drives demand | Effective | `contractor-capacity.ts#contractorBookedShare` :115–136 — `z=(week-31)/3`, `exp(-0.5*z²)`, noise `0.55+0.45*n`; `#PEAK_WEEK` :42, `#SEASON_SPREAD_WEEKS` :52 | source-verified | Pass |
| Seeded weekly pool 60 × 0.85–1.15 | Effective | `contractor-capacity.ts#contractorPoolCrewDays` :90–107 — `round(base*(0.85+0.3*draw))`, `hauling` base 60 :58 | source-verified | Pass |
| Booked share visible before committing | Observable | `contractorWeekQuote#bookedCrewDays` / `remainingCapacityPct` :229–256 surfaced in `get_machinery_status` :206–233 and `get_contractor_market` :856–869 | source-verified | Pass |
| 9-week scan finds a workable slot | Observable / Repeatable | `contractor-capacity.ts#bookContractor` failure scan :303–317 (`weekIndex..weekIndex+8`) via `#nextWeekWithCapacity` :177–188; `get_contractor_market` `nextWeekWithCapacity` :860–867 (8-week horizon) | source-verified | Partial |
| Booked share / next week are the agent-specific truth | Observable | `get_contractor_market` uses raw `quote.remainingCapacityPct` :860–862, ignoring `contractorContext`; `get_machinery_status` adjusts :209–218 | source-verified | **Fail (CH-05)** |
| Peak exhaustion returns `CONTRACTOR_UNAVAILABLE`, not an invisible queue | Observable / Recoverable | `contractor-capacity.ts#bookContractor` :312–317; handler `machinery.ts:1100–1109` and `:1201–1210` return code `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` | source-verified | Pass |
| Booking before harvest / field-wet timing is a documented trade-off | Intent | `lat.md/crop-operations.md#Hauling and storage` :19–23; `lat.md/marketing-channels.md#Elevator and freight` :37–41 | committed-artifact | Context |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `get_contractor_market` (phase `*`, read-only) `machinery.ts:845–850`; `get_machinery_status` (phase `*`) :184–190; `hire_contractor` (phase `M/A/E`, `startDay`/`bookOnly` in closed schema) :888–893; `nextWeekWithCapacity` is an engine helper `contractor-capacity.ts:177–188`, not a public tool |
| Registration / availability predicate | `machineryToolEntries` orders 43/71.9/72 (`machinery.ts:180, 842, 885`); `registry.ts#availableToolsForState` :498–517; `dispatcher.ts#availableTools` :480–481 |
| Handler | `machinery.ts:851–882` (market), `:190–303` (status), `:894–1424` (hire) |
| Engine mutation | None while scanning; `contractorWeekQuote` is pure :229–256 |
| Scheduler/Night caller | `labor-system.ts:606–611` settles due bookings; pool drawdown itself is recomputed from seed each call rather than persisted |
| Persisted state + invariants | `weekIndex` derived from `startDay` (`machinery.ts:1091`, `:1151`); `bookedCrewDaysForWeek` re-derives own drawdown from `state.scheduled` :105–118 |
| Observation / alert | `get_machinery_status` 8 adjusted quotes + `nextAvailableWeek` :208–232; `get_contractor_market` 8 raw weeks + `nextWeekWithCapacity` :857–868; no seasonal notice in `observe-alerts.ts` (keyword scan found none) |
| Ledger / NAV settlement | None at scan time; later booking cost posts at Night `coop-system.ts:480–492` |
| Evidence class | source-verified / committed-artifact as marked |

**Conclusion.** The physical window model works and exhaustion is reported specifically. The agent-facing "best week" answer is inconsistent between the two quote tools, which is material for a 9-week-ahead booking decision. See CH-05.
