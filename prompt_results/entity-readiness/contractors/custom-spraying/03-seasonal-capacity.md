# Stage 3 - Best and worst time to hire: seasonal capacity windows

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Fully functional** (the capacity model is real and drives the booking gate), with Low drift between the published eight-week surface and the prompt's nine-week scan.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| Pool seeds 40 × 0.85-1.15 weekly | `Math.max(1, Math.round(base * (0.85 + 0.3 * draw)))` on the `contractors` stream keyed by service and week (`src/farmbench/engine/contractor-capacity.ts:142-163`) | source-verified | Pass |
| Demand is a Gaussian around peak week 16 with 3-week spread | `weeksFromPeak = (weekIndex - PEAK_WEEK[service]) / SEASON_SPREAD_WEEKS; seasonal = exp(-0.5 * weeksFromPeak^2)` (`contractor-capacity.ts:171-196`) | source-verified | Pass |
| Peak can starve capacity | At week 16 `seasonal = 1`, booked share is `0.55 + 0.45 * noise` in [0.55, 1.0], so remaining is 0-45% of a 34-46 crew-day pool | source-verified arithmetic | Pass |
| Booked share visible before commit | `contractorMarketView` publishes `seedBookedCrewDays`, `remainingCapacityPct`, `quotedRateCents` per service-week (`src/farmbench/tools/registry/machinery.ts:448-498`); observation quote strip (`src/farmbench/engine/observe-views.ts:5509-5541`) | source-verified | Pass |
| Peak exhaustion fails with `CONTRACTOR_UNAVAILABLE` | `bookContractor` returns the code with `nextAvailableWeek` (`contractor-capacity.ts:401-435`); handler maps it to a refusal notice (`hire-contractor.ts:558-579`); code registered (`src/farmbench/tools/tool-codes.ts:190`) | source-verified | Pass |
| No silent queue on exhaustion | Booking is refused; nothing is appended to `scheduled` on the failure branch (`hire-contractor.ts:558-579`) | source-verified | Pass |
| 8-week (not 9-week) scan | Quote surface 8 weeks (`machinery.ts:659`, `hire-contractor.ts:504-511`), `bookContractor` candidate scan 8 (`contractor-capacity.ts:420-429`), `nextAvailableWeekForService` 8 (`hire-contractor.ts:180-196`); committed test pins the eight-week horizon (`tests/contractor-quote.test.ts:64-79`) | source-verified / committed-artifact | Low drift (CSP-12) |
| Market view availability capped at physical pool | Not capped: `availableCrewDays = floor(adjusted/100 * pool)` (`machinery.ts:472-484`) versus `contractorAvailableCrewDays` (`contractor-capacity.ts:464-477`) | source-verified | Fail (CSP-08) |

## Full trace

- **Public tool/action and schema**: `get_contractor_market`, `get_machinery_status` (`contractor.quotes`), `get_shared_market` (`contractor` / `contractorCapacity`), `hire_contractor`.
- **Registration and availability**: `get_contractor_market` order 71.9 phase `*`; `get_machinery_status` order 43 phase `*`; `hire_contractor` order 72 `M/A/E` gated by external labour.
- **Handler**: `contractorMarketView` (`machinery.ts:448-498`); `bookContractor` (`contractor-capacity.ts:363-436`).
- **Engine mutation**: `contractorPoolCrewDays`/`contractorBookedShare` are pure seeded functions; the only mutation is the booking item.
- **Scheduler/Night caller**: settlement in `settleDueContractorBookings` (`coop-system.ts:1138-1457`).
- **Persisted state and invariants**: bookings persist in `scheduled[]`; the seeded pool is stateless and re-derived from the run seed each read, so the same week always quotes the same pool.
- **Observation/alert**: quote strips in `contractor.quotes` for spraying, plant, drill, till, hauling, tiling, baling, trucking and combine harvest (`observe-views.ts:5506-5807`); `npcContractorCapacityPct` beside the farm's score (`observe-views.ts:5818-5819`).
- **Ledger/NAV settlement**: none at quote time; booking fee at settlement.
- **Exact symbols**: `contractorPoolCrewDays`, `contractorBookedShare`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `contractorWeekQuote`, `bookContractor`.
- **Evidence class**: source-verified; committed-artifact for the eight-week pin.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass - quotes readable in every phase; booking gated by real capacity |
| Executed | Pass - the seeded draw is the value used by the booking gate |
| Effective | Pass - capacity exhaustion is a real refusal, not a cosmetic readout |
| Observable/recoverable | Pass - `nextAvailableWeek` and the market read are published; spray booking has no dedicated alert (CSP-10) |
| Settled/durable | N/A |
| Repeatable/economical | Partial - the pool is deterministic per week/year and repeats |

## Assessment

This is the strongest part of the entity. The pool is per service, seeded and bounded; NPC demand is a Gaussian around the published peak; the hard 0% cliff is reachable; and the booking path refuses instead of queueing. Two caveats remain: the prompt's nine-week-ahead scan is not implemented (the code and a committed test pin eight weeks), and the market readout computes `availableCrewDays` without the physical-pool cap that the booking gate applies, so a high-standing farm can be shown more crew-days than it can actually book (`CSP-08`).
