# 3. Best and worst time to hire: seasonal capacity windows

## Scope

Verify the seeded 60-base crew-day pool (`0.85–1.15` weekly), the Gaussian booked-share around peak week 31 with 3-week spread, the visibility of booked share before committing, the 8-week quote scan, and the peak-exhaustion behaviour (`CONTRACTOR_UNAVAILABLE`).

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `contractorPoolCrewDays` uses `BASE_POOL_CREW_DAYS.hauling=60`, seeded `uniform` draw, `Math.round(60*(0.85+0.3*draw))`, floor 1. `contractorBookedShare` uses `PEAK_WEEK.hauling=31`, `SEASON_SPREAD_WEEKS=3`, Gaussian `exp(-0.5*((week-31)/3)^2)` scaled by noise `0.55+0.45*draw`. `contractorWeekQuote` publishes pool/booked/remaining/base/quoted/index. | `src/farmbench/engine/contractor-capacity.ts:114-140,162-228` | source-verified |
| **Reachable** | `get_contractor_market` and `get_machinery_status` expose the 8-week hauling quotes (`quotes`/`contractor.quotes`), including `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`; `nextWeekWithCapacity` is published. | `machinery.ts:446-515,666-690,2081-2115`; probe `discovery` | runtime-probed + source-verified |
| **Executed** | `bookContractor` evaluates `contractorAdjustedRemainingPct` + `contractorAvailableCrewDays`; at 0% or insufficient days it returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}` and scans 8 candidate weeks through `nextWeekWithCapacityFor`. `hire_contractor` repeats the per-week capacity check for multi-week windows and adds a `CONTRACTOR_UNAVAILABLE` notice. | `contractor-capacity.ts:414-465`; `hire-contractor.ts:533-664` | source-verified |
| **Effective** | Probe at day 1: hauling week 0 pool 56, seeded booked 0, remaining 45.45%, available 25, quote 1020c. At day 218 (week 31): pool 65, seeded booked 47, remaining 12.59% (before own booking), available 8, quote 1510c. Peak-week capacity exists but is materially reduced; the NPC share is applied in read tools. | probe `discovery.firstWeekSnapshot`, `quoteConsistency.marketWeek0` | runtime-probed |
| **Observable & recoverable** | `bookContractor` returns `nextAvailableWeek` for the exact requested crew-days; `hire_contractor` returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` and an actionable notice; if the booking horizon is exceeded it names `get_contractor_market`. | `contractor-capacity.ts:448-465`; `hire-contractor.ts:565-583,644-664` | source-verified + runtime-probed |
| **Settled & durable** | Capacity is derived from seed + persisted bookings each call; `bookedCrewDaysForWeek` counts scheduled rows and immediate markers (`hire_contractor_crew`, `custom_job_crew`). No separate mutable pool counter. | `hire-contractor.ts:119-161` | source-verified |
| **Repeatable & economical** | Seed controls the weekly draw; probe used a fixed seed. Seasonal economics are not established by one probe; see F-02/F-03/F-04 for capacity and price inconsistencies across surfaces. | `contractor-capacity.ts:162-228`; probe output | runtime-probed + source-verified |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| 60 base × 0.85–1.15 pool | `BASE_POOL_CREW_DAYS`, `contractorPoolCrewDays` | source-verified | pass |
| Peak week 31, spread 3, Gaussian share | `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `contractorBookedShare` | source-verified | pass |
| 8-week quotes include booked share/remaining | `contractorWeekQuote`, `contractorMarketView` | source-verified + runtime-probed | pass |
| Exhaustion returns unavailable | `bookContractor` result / `hire_contractor` notice | source-verified | pass (not exhausted in probe) |
| Booking gate applies NPC share | `bookContractor` `contextForWeek` vs `contractorContext` | source-verified + runtime-probed | F-02 High |
| Shared market shows same capacity | `sharedMarketReport` `contractorCapacity` | runtime-probed | F-04 Medium |
| Late-year yearIndex rollover | `contractorMarketView` offsets | source-verified | F-10 Low |

## Findings

- **F-02 (High)** the booking gate ignores `npcBookedSharePct`, so in the default NPC arena the bookable pool is larger than the published capacity (probe: 26 crew-days admitted vs 25 published).
- **F-04 (Medium)** `get_shared_market` top-level capacity ignores the NPC share and the helper.
- **F-10 (Low)** week offsets past 52 keep the old `yearIndex` in seeded draws.

## Stage verdict

**Partially functional.** The seasonal curve, pool, 8-week visibility and exhaustion code are implemented and probe-visible, but the effective bookable capacity is not the capacity published by the read tools when the NPC arena is active, and quote basis issues (F-03) further distort the seasonal decision.

