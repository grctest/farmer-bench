# Stage 3 — Best and worst time to hire: seasonal capacity windows

**Stage verdict: Partially functional.** The seeded week-6 Gaussian, 3-week
spread and 20-crew-day × 0.85–1.15 pool are genuinely implemented and visible;
peak exhaustion returns `CONTRACTOR_UNAVAILABLE`. The published next-week hint
can disagree with the actual farm-adjusted availability (CD-04).

## Persona anchors

Seed `1`, `standard`, day 1–365. Week 6 (run days ~36–42) is the target; the
persona compares `get_contractor_market` weeks 3–9 before committing and avoids
cold-soil early weeks.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Peak week 6, spread 3 | source-verified | `contractor-capacity.ts#contractorBookedShare` :115-136, `PEAK_WEEK` :39-49, `SEASON_SPREAD_WEEKS` :52 | `weeksFromPeak = (week-6)/3`, `exp(-0.5 x^2)` :123-124 |
| Weekly pool 20 × 0.85–1.15, never bought with price | source-verified | `contractor-capacity.ts#contractorPoolCrewDays` :90-107 | `max(1, round(20*(0.85+0.3*draw)))` :106 |
| Booked share visible before committing | source-verified | `contractor-capacity.ts#contractorWeekQuote` :229-256; `machinery.ts:206-233, 857-881` | `bookedCrewDays`, `remainingCapacityPct`, `index` published |
| 0% remaining → `CONTRACTOR_UNAVAILABLE` | source-verified | `commercial-helpers.ts#contractorRate` :12-14; `contractor-capacity.ts:283-300`; `machinery.ts:1100-1110` | `RangeError` caught as rejection, non-destructive |
| 9-week scan through `nextWeekWithCapacity` | source-verified | `contractor-capacity.ts#bookContractor` :301-317; `#nextWeekWithCapacity` :177-188 | scans `weekIndex..weekIndex+8` |
| Published next week agrees with adjusted availability | source-verified | `machinery.ts:857-863` vs `:214-219`; `contractor-capacity.ts:303-310` vs `:279-282` | **disagree** — CD-04 |
| Soil-temperature gate governs drilling | source-verified | `registry-work-order-planting.ts:913-944` | cold soil warns; `germinationFactor <= 0` → `COLD_SEEDBED_ZERO_YIELD` |
| Price cannot create crew-days | source-verified | `contractor-capacity.ts#bookContractor` :265-283 | `offeredRateCents` accepted but never used |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `get_contractor_market` (phase `*`, no args) returns `firstWeek`, `weekCount: 8`, `quotes[service].weeks`, `nextWeekWithCapacity`, `contractorScore`, `cancellationPct` (`machinery.ts:870-881`); `get_machinery_status` (phase `*`) returns `contractor.quotes` with adjusted `remainingCapacityPct`, `quotedRateCents`, `nextAvailableWeek` (`machinery.ts:234-239`). |
| Registration / availability predicate | Both `machineryToolEntries` :180-1508, provider-visible, phase `*`; no external-labour gate on reads. |
| Handler | `machinery.ts:851-883` and `:190-304` respectively. |
| Engine mutation | None; pure reads. |
| Scheduler/Night caller | NPC drawdown is seeded analytically (`contractorBookedShare`), not a live Night NPC booking pass; no scheduler call in this stage. |
| Persisted state + invariants | `state.clock.day` sets `weekIndex` :205, :855; no state mutation. |
| Observation / alert | `regionalContractorIndex` :167-174 publishes a monotonic crunch index; alerts for booking deadlines arrive only through the generic payable wall (`observe-alerts.ts` imports `upcomingObligationItems` at :20). There is no drill-specific "peak sold out" alert. |
| Ledger / NAV settlement | None. |
| Exact source symbols | `contractor-capacity.ts#contractorPoolCrewDays#contractorBookedShare#contractorRemainingCapacityPct#regionalContractorIndex#nextWeekWithCapacity#contractorWeekQuote`, `commercial-helpers.ts#contractorRate`, `machinery.ts#get_machinery_status#getContractorMarketToolEntry`. |
| Evidence class | source-verified. |

## Gate disposition

- **Exposed / Reachable:** pass — 8-week quotes visible with no prerequisites.
- **Executed / Effective:** pass for the curve itself; source-derived arithmetic shows the 20-day pool is a physical ceiling and a high offer cannot exceed it.
- **Observable/recoverable:** partial — index and quotes are published, but no specific sold-out alert and the next-week hint can mislead (CD-04).
- **Settled/durable:** not applicable here.
- **Repeatable/economical:** pool is reseeded deterministically per seed/week (`uniform(seed,'contractors',...)` :98-104); economics not runtime-probed.

## Related findings

CD-04 (Medium), CD-08 (booking/quote history absent from observation).
