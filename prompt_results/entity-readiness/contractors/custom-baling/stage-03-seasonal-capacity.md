# Stage 3 - Best and worst time to hire: seasonal capacity windows

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Partial.** The seeded weekly pool (30 base crew-days x 0.85-1.15), the week-24 Gaussian peak with a 3-week spread and the quadratic rate curve are present and drive the quote. Peak exhaustion is structurally reachable and returns `CONTRACTOR_UNAVAILABLE`; no price can buy capacity that is gone. But the "best/worst time" is only a price signal: the baling hire reads nothing about swath curing, rain or moisture, and the scan surface is 8 weeks, not 9. For this fixed seed the tightest week is week 25 at 16.13% remaining (2,880 c/acre), not an exhausted week.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_contractor_market`, `get_machinery_status`, `hire_contractor` | orders 71.9 / 43 / 72 | quote builders | none (quote) | `bookContractor` for hire | none for quotes | 8 weeks x 9 services with `peakWeek` in the observation | none | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` | source-verified |
| Reachable | `hire_contractor` | `M/A/E`, external labour allowed | handler | at most one booking | - | booked item draws the pool | - | - | `#contractorBookedShare` | source-verified |
| Executed | capacity exhaustion | - | `bookContractor` lines 389-436 | none on failure | - | no booking written | `CONTRACTOR_UNAVAILABLE` + refusal notice | none | `#bookContractor` | source-verified |
| Effective | - | - | rate curve consumes remaining pct | no curing/moisture effect | - | - | peak-week pressure visible as a higher quote | cost rises with scarcity | `src/farmbench/engine/commercial-helpers.ts#contractorRate` | source-verified |
| Observable | - | - | - | - | - | - | `remainingCapacityPct`, `bookedCrewDays`, `index`, `peakWeek`, `nextWeekWithCapacity` | - | `src/farmbench/engine/observe-views.ts` lines 5726-5799 | source-verified |
| Repeatable | - | - | - | - | - | pool is stateless per (seed, year, service, week) | - | - | `#contractorPoolCrewDays` | source-verified |

## Trace

### 1. Seeded weekly pool

`contractorPoolCrewDays(seed, service, weekIndex, yearIndex)` draws on the `contractors` stream at day `yearIndex*365 + weekIndex*7`, phase coordinate `rngPhaseCoordinate(yearIndex,'Morning',service,week)`, index 0, and returns `max(1, round(base * (0.85 + 0.3*draw)))` (`contractor-capacity.ts` lines 142-163). For baling `base = 30`, so the pool is an integer in 26..34. The pool does not grow with price.

### 2. NPC booked share

`contractorBookedShare` computes `weeksFromPeak = (week - 24)/3`, `seasonal = exp(-0.5*weeksFromPeak^2)`, a second draw at index 1 for `noise`, and `booked = seasonal * (0.55 + 0.45*noise)` clamped to 0..1 (`contractor-capacity.ts` lines 171-196). `contractorWeekQuote` rounds `bookedCrewDays = round(pool * share)` (`323-356`). The curve is extremely concentrated: at +/-3 weeks seasonal is 0.606, at +/-6 weeks 0.135, at +/-9 weeks 0.011.

### 3. Source-derived table for the fixed seed

Recomputed from the published RNG formula (BLAKE2b-64, high 53 bits, length-framed coordinates); the port reproduces a historical runtime-probed value (seed `1`, combine, week 0, pool 25, prior report `quote-book-cancel.md`) but this table itself is **source-derived, not re-probed**.

| Week | Pool | Booked share | Booked crew-days | Remaining | Quote (c/acre) | 40-acre cost |
|---|---|---|---|---|---|---|
| 0 | 29 | 0.0000 | 0 | 100.00% | 1400 | 56,000 |
| 18 | 31 | 0.0906 | 3 | 90.32% | 1420 | 56,800 |
| 21 | 33 | 0.5344 | 18 | 45.45% | 2030 | 81,200 |
| 24 (peak) | 33 | 0.7774 | 26 | 21.21% | 2710 | 108,400 |
| 25 (tightest) | 31 | ~0.84 | 26 | 16.13% | 2880 | 115,200 |
| 27 | 34 | 0.4244 | 14 | 58.82% | 1760 | 70,400 |
| 30 | 29 | 0.1013 | 3 | 89.66% | 1430 | 57,200 |

Bounds that hold for every seed on a bookable week (remaining > 0): quote in 1,400..3,500 c/acre; 40-acre cost in 56,000..140,000 cents. At exactly 0% remaining the published quote is 0, which reads as "not bookable", not "free".

### 4. Peak exhaustion and the hard cliff

`contractorWeekQuote` returns `quotedRateCents: 0` when remaining is 0 (`contractor-capacity.ts` lines 350-353). `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}` when `remainingCapacityPct <= 0` or when the requested crew-days exceed the physically capped available days (`358-436`). `hire_contractor` turns that into a structured result plus a notice pointing at `get_contractor_market` (`hire-contractor.ts` lines 558-579 and 726-747); no cash or booking moves. Zero remaining is reachable at week 24 when `round(pool*share) >= pool`, i.e. share >= ~0.985 (noise >= ~0.966); it is seed-dependent and did **not** occur on the fixed seed. `contractorRate` also throws `RangeError('CONTRACTOR_UNAVAILABLE')` at `remaining <= 0` (`commercial-helpers.ts` lines 20-22); that helper is pure and non-destructive, and the live tool paths guard it (quote 0, or `Math.max(1, ...)`).

### 5. Price cannot buy capacity

`bookContractor` receives `offeredRateCents` but never uses it to compute pool, crew-days or success (`contractor-capacity.ts` lines 363-436). `hire_contractor` validates the offer only to reject below-quote and to echo an above-quote offer as ignored (`hire-contractor.ts` lines 584-613 and 752-776). There is no branch in which a higher offer changes the booking.

### 6. Curing window and timing risk

The intended timing risk (too early = wet bales; too late = rain and feed gap) is modelled only in the forage enterprise (`forage.ts#cureWindrowDay`, `#baleForage`, `#advanceForageNight`; see Stage 6). The baling hire does not read `projectForageWindrows`, field moisture, weather or the observation's forage block, so it cannot find a "curing window" and does not warn that the crew cannot bale the windrow. That is BAL-08. The quote surface is 8 weeks (`weekCount = 8`), not the spec's 9 (BAL-15).

## Findings

- BAL-05 (Medium) - capacity readouts disagree (detailed in Stage 4/5).
- BAL-08 (Medium) - no curing/moisture coupling on the hire.
- BAL-15 (Low) - 9-week spec vs 8-week source.

## Not re-probed

Peak exhaustion on any seed is a source-level possibility, not an observed event; on the fixed seed it did not occur in the source-derived table. A fixed-seed dispatcher probe would be required to observe an actual `CONTRACTOR_UNAVAILABLE` at peak.
