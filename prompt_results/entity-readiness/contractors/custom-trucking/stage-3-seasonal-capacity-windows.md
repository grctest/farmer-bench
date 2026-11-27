# Stage 3 — Best and worst time to hire: seasonal capacity windows

**Claim scope.** Peak week 31 with a 3-week Gaussian spread, a 50 × 0.85–1.15 seeded weekly pool, visible booked share, a workable 9-week scan, and specific `CONTRACTOR_UNAVAILABLE` at peak exhaustion — all inside the 365-day horizon. Claims are **source-verified** arithmetic; runtime not re-probed, so no seed-specific availability is claimed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| Peak week 31, spread 3 for `trucking` | `contractor-capacity.ts#PEAK_WEEK` `:39–49` (`:45`); `#SEASON_SPREAD_WEEKS` `:52`; `#contractorBookedShare` `:115–136` (`weeksFromPeak = (weekIndex - 31)/3` at `:123`, Gaussian at `:124`, `booked = seasonal*(0.55+0.45*noise)` at `:134`) | source-verified | pass |
| 50 base crew-days × 0.85–1.15 weekly | `#BASE_POOL_CREW_DAYS` `:55–65` (`:61`); `#contractorPoolCrewDays` `:90–107` (`Math.max(1, Math.round(base*(0.85+0.3*draw)))` at `:106`) | source-verified | pass |
| Peak week inside the 365-day horizon | Week 31 = run days 218–224 under `weekIndex = floor((day-1)/7)` (`machinery.ts:205`, `:855`, `:1091`, `:1192`); horizon 365 days (`dispatcher.ts` horizon guard `:1198–1222`; `clock.ts`) | source-verified | pass (arithmetic, not runtime) |
| Booked share visible before committing | `contractorWeekQuote` publishes `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `index` (`:212–256`); emitted by `get_machinery_status` (`:206–233`) and `get_contractor_market` (`:856–869`) | source-verified | pass (but see CT-07) |
| 9-week scan can find a workable slot | `bookContractor` candidate loop `weekIndex..weekIndex+8` (`:303–311`) and `nextWeekWithCapacity` (`:177–188`); `get_machinery_status` uses an 8-week array (`:208`) | source-verified | partial (CT-08) |
| Exhaustion returns specific, non-destructive code | `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` (`commercial-helpers.ts:12–14`); `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}` (`:201–209`, `:312–317`); handler maps to `CONTRACTOR_UNAVAILABLE` with no state change (`machinery.ts:1100–1110`, `:1201–1210`) | source-verified | pass |
| Booked-share pool can still fill at peak | At peak seasonal = 1 and noise ∈ [0,1) → booked share ∈ [0.55,1.0]; pool 43–58; remaining crew-days ≈ 0–26. A 10-crew-day job (100 acres) can fit in many draws but not all | source-verified | pass with caveat |

## Full trace

- **Public tool/action + exact schema.** `get_contractor_market` and `get_machinery_status` (phase `'*'`, read-only by `get_` prefix, `registry.ts#toolViewFor:539–557`); `hire_contractor` with `startDay`/`bookOnly` for a future window (`machinery.ts:971–1016`).
- **Registration/availability predicate.** Single registration as stage 1; reads available in all phases, hire in `M/A/E`; external-labor gate unchanged.
- **Handler.** `contractorPoolCrewDays`/`contractorBookedShare` are called only via `contractorWeekQuote` (`:229–256`), which is invoked by the two read tools (`machinery.ts:207–218`, `:858`) and by `bookContractor` (`:278`, `:305`). No other caller draws these streams.
- **Engine mutation.** None for the reads. Booking consumes `crewDays` through `contractorContext(state, service, week)` (`machinery.ts:121–130`, `:1093–1099`) and persists `quantity: crewDays` (`:1156`). The physical pool is seeded by `(seed, 'contractors', day, phaseCoordinate(0,'Morning',service,week), stream)` (`contractor-capacity.ts:98–104`, `:125–131`), so it is deterministic and stream-isolated (`simulation.md#Determinism`).
- **Scheduler/Night caller.** No Night caller reseeds the pool; `settleDueContractorBookings` removes the scheduled item at due day (`coop-system.ts:409–414`, `:500`) so the farm's own drawdown `bookedCrewDaysForWeek` (`machinery.ts:105–118`) falls back automatically on later weeks.
- **Persisted state + invariants.** `scheduled[]` items are bounded by count `FOUNDATION_BOUNDS.maxContractorTerms` (`machinery.ts:1081–1090`); `dueDay` 1..365 validated (`:1033–1064`); unique ids `invariants.ts:831–832`.
- **Observation/alert.** `nextAvailableWeek` surfaced in both read tools (`:228–231`, `:867`); on rejection the handler returns `nextAvailableWeek` (`machinery.ts:1107`, `:1208`) as the recovery hint. Observation itself does not publish the 8-week curve (CT-06).
- **Ledger/NAV settlement.** None at quote time; the future booking cost is off-NAV until Night (CT-10). Standing read from `getCounterpartyReputation(state,'contractor').score` (`:128`) adjusts available capacity via `reputationAdjustedContractorCapacityPct` (`:336–339`).
- **Evidence class:** source-verified arithmetic; no runtime probe.

## Gates

- **Exposed:** pass.
- **Reachable:** pass — booked share and next week are visible before committing through both read tools.
- **Executed:** pass — the Gaussian/pool functions have live callers in both reads and in `bookContractor`.
- **Effective:** pass — seasonal scarcity changes both quoted rate (via remaining pct) and the accept/reject decision.
- **Observable+recoverable:** partial — the failure scan and market tool use unadjusted capacity (CT-07, CT-08), so the suggestion can mislead.
- **Settled+durable:** pass — bookings are removed at settlement and capacity drawdown is recomputed from persisted items.
- **Repeatable+economical:** not verifiable; deterministic reseeding is source-evident, but no fixed-seed run was probed.

Findings: CT-07, CT-08, CT-10.
