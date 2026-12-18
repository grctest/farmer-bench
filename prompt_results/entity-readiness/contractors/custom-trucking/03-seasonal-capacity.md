# Stage 3 — Best and worst time to hire: seasonal capacity windows

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: does the seeded weekly pool, the peak-week Gaussian booked share and the 2.5× rate ceiling actually price the post-harvest trucking crunch, is the booked share visible before committing, can a scan find a workable slot, and does exhaustion refuse specifically?

**Stage result: Partial.** The seasonal model is implemented exactly as documented and the quote strip is visible, but three reads overstate or misstate it at non-neutral standing: the next-week hint can exceed the physical pool (TRK-M3), standing changes the charged rate (TRK-M4), and `bookedCrewDays` is re-derived from adjusted capacity (TRK-M6).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| Weekly pool is 50 × 0.85–1.15, seeded per service/week/year | source-verified | `contractor-capacity.ts#contractorPoolCrewDays` (lines 142-163): `max(1, round(50 × (0.85 + 0.3 × draw)))` | Pass |
| Demand is a Gaussian around peak week 31 with a 3-week spread | source-verified | `#contractorBookedShare` (lines 171-196): `exp(-0.5 × ((week − 31)/3)²) × (0.55 + 0.45 × noise)` clamped to [0,1] | Pass |
| Peak week can exhaust the pool | source-verified | At peak, share ∈ [0.55, 1); `#contractorWeekQuote` rounds `pool × share`, so remaining can reach 0 for a small pool; any request larger than free crew-days also fails | Pass (structured refusal) |
| Rate curve is 900 × (1 + 1.5 × booked²), capped at 2.5× = 2,250c | source-verified | `engine/commercial-helpers.ts#contractorRate` (lines 16-29); `#CONTRACTOR_RATE_CEILING_MULTIPLE` (line 13) | Pass |
| `PEAK_WEEK`/`SEASON_SPREAD_WEEKS` are the values actually used | source-verified | Read only inside `contractorBookedShare` (lines 183-184) | Pass |
| Booked share is visible before committing | source-verified | `get_machinery_status` (machinery.ts 643, 659-665) and `get_contractor_market` (1946-1979) publish `weeks[]` with `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays`; `buildObservationTail` publishes the same strips (observe-views.ts 5509-5807) | Pass |
| The scan can find a workable slot | source-verified | `contractor-capacity.ts#nextWeekWithCapacityFor` (lines 254-280) used by `bookContractor` (420-429) and `hire-contractor.ts#nextAvailableWeekForService` (172-197) | Pass |
| Exhaustion refuses with `CONTRACTOR_UNAVAILABLE` and a next week, not a silent queue | source-verified | `contractor-capacity.ts#bookContractor` (lines 401-435); `hire-contractor.ts` (558-579, 726-746) | Pass |
| The next-week hint never exceeds what the booking gate allows | source-verified | `nextWeekWithCapacityFor` uses `contractorAdjustedRemainingPct` without the physical-free cap in `#contractorAvailableCrewDays` (lines 464-477) | Fail (TRK-M3) |
| Standing affects capacity only, not price | source-verified | `bookContractor` prices from the reputation-adjusted `remainingCapacityPct` (lines 390-405) | Fail (TRK-M4) |
| Published `bookedCrewDays` equals seeded + own bookings | source-verified | `tools/registry/machinery.ts#contractorMarketView` (lines 479-482) derives it from adjusted remaining | Fail (TRK-M6) |

## Full trace

- **Public tool/action and schema.** `get_machinery_status` (`action: status`, phase `*`), `get_contractor_market` (`action: get_contractor_market`, phase `*`), `get_shared_market` (`service` enum), `hire_contractor`.
- **Registration and availability predicate.** All registered once in `machineryToolEntries`/`foundationToolEntries`; the market/status reads have no state predicate; the hire is external-labour gated.
- **Handler.** `contractorMarketView` (machinery.ts 448-498); `get_contractor_market` (1955-1979); `get_machinery_status` (644-665); `hireContractorToolEntry` (209-1316).
- **Engine mutation.** Seasonal draws are pure seeded reads (`core/rng.ts#uniform` on the `contractors` stream, coordinates keyed by service and week). A booking writes one scheduled item; a settlement writes the ledger and standing. No state is written by the quote path.
- **Scheduler/Night caller.** `settleDueContractorBookings` at Night charges the locked cost at the booking's due day.
- **Persisted state and invariants.** No seasonal state is persisted: every quote is recomputed from seed + week + year + this farm's scheduled bookings. Bookings persist as `contractor_booking` rows.
- **Observation/alert.** `buildObservationTail` publishes per-service 8-week strips with `peakWeek`, `nextAvailableWeek`, `nextAction`; `contractorBookingAlerts` (`observe-alerts.ts` 2901-2976) surfaces till/bale/plant booking deadlines with the 25% forfeiture figure.
- **Ledger/NAV settlement.** Rate × acres (or the 25% penalty) posts to `contractor_expense`/cash; the pending booking is a NAV obligation.
- **Exact source symbols.** `contractorPoolCrewDays`, `contractorBookedShare`, `contractorRemainingCapacityPct`, `contractorQuotedRateCents`, `regionalContractorIndex`, `contractorWeekQuote`, `contractorRate`, `contractorAdjustedRemainingPct`, `contractorAvailableCrewDays`, `nextWeekWithCapacityFor`, `contractorMarketView`.
- **Evidence class.** source-verified. Exact seeded numeric values for the recorded seed were not re-probed; the structural inequalities above hold for every seed.

## Stage findings

- **TRK-M3 (Medium)** — next-week hints and published available crew-days ignore the physical-free cap at trusted standing.
- **TRK-M4 (Medium)** — the standing factor is applied to the remaining-capacity figure that prices the rate.
- **TRK-M6 (Medium)** — `bookedCrewDays` in the market view is re-derived from adjusted remaining instead of counted.

## Stage verdict

The seasonal model itself (peak 31, spread 3, 50-day pool, 0.85–1.15 variation, quadratic rate to a 2.5× ceiling) is faithfully implemented. What an agent *sees* about scarcity and what it *pays* diverge from the physical pool in the standing-adjusted read path, so the stage is partial rather than fully functional.
