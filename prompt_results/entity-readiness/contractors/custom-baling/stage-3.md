# Stage 3 — Best and worst time to hire: seasonal capacity windows

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified arithmetic**; peak exhaustion is a source-derived possibility, not a runtime observation.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | 8-week quote surface (`machinery.ts:206-233`) and `get_contractor_market` (`851-882`) |
| Reachable | Pass | quotes available in phase `*`, no external-labour gate on reads |
| Executed | Pass (source) | `contractorWeekQuote` computes pool/share/remaining per week |
| Effective | Pass | Gaussian peak at week 24 with 3-week spread; pool 30 × 0.85–1.15 |
| Observable + recoverable | Partial | `nextAvailableWeek` returned on failure; but `get_contractor_market` uses unadjusted remaining (CB-05) |
| Settled + durable | n/a | — |
| Repeatable + economical | Pass (source) | deterministic per seed/week |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Peak week 24, spread 3 weeks | `contractor-capacity.ts:44,52`; formula `123-124` | source-verified | Pass |
| Weekly pool = 30 × (0.85 + 0.3·draw) → 0.85–1.15 | `contractor-capacity.ts:60,98-107` (line 106) | source-verified | Pass |
| Gaussian booked share rises into window, clamps 0..1 | `contractor-capacity.ts:115-136` (`seasonal = exp(-0.5 z²)` at 124; `booked = seasonal*(0.55+0.45*noise)` at 134) | source-verified | Pass |
| Agent sees booked share / remaining | `contractorWeekQuote` exposes `bookedCrewDays`, `remainingCapacityPct` (`contractor-capacity.ts:212-221,243-255`); `machinery.ts:238` | source-verified | Pass |
| Peak exhaustion → `CONTRACTOR_UNAVAILABLE` | `contractor-capacity.ts:283-317` (zero-available failure at 283/312-317); `machinery.ts:1100-1110,1201-1210` | source-verified | Pass (source-reachable when `bookedCrewDays` rounds to `poolCrewDays`) |
| 9-week scan finds next week with room | `contractor-capacity.ts:303-311` (`weekIndex..weekIndex+8`) + `nextWeekWithCapacity` (`177-188`) | source-verified | Pass |
| Price cannot buy capacity | `bookContractor` `offeredRateCents` accepted but never used (`contractor-capacity.ts:270,274-287`); `availableCrewDays` derived only from remaining pct (`280-283`) | source-verified | Pass |
| Too early = wet swath / too late = rain loss are farmer-owned | `forage.ts:448-522` and `harvest-moisture.ts` moisture gates; contractor path has no curing check (`machinery.ts:1239-1316`) | source-verified | Pass (risk not waived) |
| Curing-window alert naming next action | none in `observe-alerts.ts`; CB-04 | source-verified | Fail |

## Full trace

- **Public tool/action + schema:** `get_machinery_status` (phase `*`, schema from `input-schema-fallbacks.json`) returns `contractor.quotes[].{weekIndex,poolCrewDays,bookedCrewDays,remainingCapacityPct,baseRateCents,quotedRateCents,index,nextAvailableWeek}` (`machinery.ts:206-233`). `get_contractor_market` returns 8 weeks per service plus `nextWeekWithCapacity`, `contractorScore`, `cancellationPct` (`851-882`).
- **Registration/availability predicate:** `registry.ts:498-517` (reads not gated by `externalLaborAllowed`); `providerVisibleTools` includes both (`registry.ts:520-522`).
- **Handler:** `machinery.ts:190-303` (status) and `851-882` (market).
- **Engine mutation:** none; `contractorWeekQuote` (`contractor-capacity.ts:229-256`) recomputes from seed. `contractorAdjustedRemainingPct` (`327-340`) folds the farm's own booked crew-days and reputation into remaining pct for `get_machinery_status` (`machinery.ts:214-217`) but **not** for `get_contractor_market` (`machinery.ts:861`) — CB-05.
- **Scheduler/Night caller:** `settleDueContractorBookings` consumes the booked item at its due week (`coop-system.ts:409-414`); no separate peak-window scheduler.
- **Persisted state + invariants:** `bookedCrewDaysForWeek` (`machinery.ts:104-118`) derives this farm's drawdown from persisted `scheduled` items keyed by `Math.floor((dueDay-1)/7)`, ignoring due year (CB-08).
- **Observation/alert:** quotes are in tool output only; `observe-views.ts:2382-2383` reports `npcContractorCapacityPct`; no alert names "wait for curing / rebook" (CB-04).
- **Ledger/NAV settlement:** none for quotes; a booked week settles its locked cost at Night (`coop-system.ts:480-492`).
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**; seed-specific exhaustion cannot be asserted without a runtime probe.

## Stage verdict

Capacity-window mechanics are **source-verified functional**; disclosure of the adjusted window is **partial** (CB-05, CB-04).
