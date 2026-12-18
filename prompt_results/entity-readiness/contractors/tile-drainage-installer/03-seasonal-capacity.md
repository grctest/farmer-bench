# Stage 3 — Best and worst time to hire: seasonal capacity windows

**Question:** can the agent see the seeded demand curve and make a real timing decision (peak scarcity vs off-peak availability), and do the consequences of hiring too early or too late exist?

**Verdict: Pass on the capacity mechanic; the seasonal timing carries a real design tension (peak week falls when ground may be frozen) and one unmodeled consequence (standing crop).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Weekly pool = 12 × (0.85–1.15), rounded, min 1 | `contractor-capacity.ts#contractorPoolCrewDays` (`base * (0.85 + 0.3 * draw)`) | source-verified | Pass |
| Demand is a Gaussian around peak week 38 with 3-week spread | `#contractorBookedShare` (`exp(-0.5*((w-38)/3)^2) * (0.55 + 0.45*noise)`) | source-verified | Pass |
| Booked share is visible to the agent | `machinery.ts#contractorMarketView` rows publish `bookedCrewDays`, `seededBookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`; observation tiling strip `observe-views.ts` line 5784 | source-verified | Pass |
| Peak week can exhaust capacity | arithmetic below; `#bookContractor` returns `CONTRACTOR_UNAVAILABLE` when `crewDays > availableCrewDays` | source-verified (arithmetic) | Pass (seed-dependent) |
| Refusal is specific and non-destructive | `hire-contractor.ts` returns `code: 'CONTRACTOR_UNAVAILABLE'`, `nextAvailableWeek`, and a notice; no cash/field mutation | source-verified | Pass |
| The 8/9-week scan can find an off-peak slot | `#nextWeekWithCapacityFor`, `#bookContractor` (8 candidate weeks), `hire-contractor.ts#nextAvailableWeekForService` (8 weeks) | source-verified | Pass (horizon drift TDI-L1) |
| Too early is penalized by crop disruption | no source path: tiling does not read `cropStand`, does not damage a standing crop, and does not route through tillage settlement | source-verified | **Not modeled** (gap) |
| Too late is penalized by trafficability | tiling has no `isTrafficable` gate at hire or settlement (only `till` does, `hire-contractor.ts` line 318); only frozen ground (`soil.temperatureC <= 0`) is refused | source-verified | Not modeled for tiling (frozen ground only) |
| Installing before the outlet is ready | outlet control/blocking is an independent action (`manage_water_ops`), not a prerequisite of installation | source-verified | Gap (advisory) |

## Arithmetic (source-derived, seed not executed)

Pool for a week: `round(12 × (0.85 + 0.3 × draw))` ∈ {10,…,14}.
NPC booked: `round(pool × share)`, `share = exp(-0.5((w−38)/3)²) × (0.55 + 0.45 × noise)`.

- **At peak (week 38):** `share` ∈ [0.55, 1.0) → remaining 0–45 %. For a 40-acre field (`crewDays = ceil(40/10) = 4`) a booking is possible only if available ≥ 4, i.e. remaining ≥ ~29–40 %. For a 100-acre field (`crewDays = 10`) it is impossible at peak: 10 > 45 % of a 10–14 day pool. Large jobs are pushed at least ~5 weeks off peak, and on a 10-crew-day pool week a 10-crew-day job may not be bookable at all.
- **Week 38 is days 267–273**, i.e. 22–28 November on the March-1 crop year. Fall tile installation in central Iowa is commonly done before the ground freezes; this is exactly the window where `field.soil.temperatureC <= 0` can refuse the hire (and see TDI-H1 for settlement). The seeded demand peak and the frozen-ground gate are therefore in tension by design.
- **Off-peak:** at week 20 or 50 the Gaussian is `exp(-0.5·(18/3)²) ≈ 1.5e-8`, so `share ≈ 0`, remaining ≈ 100 %, rate = 12,000¢/acre. An early-spring hire before planting is the cheapest and is the only timing that can return a same-season agronomic benefit.

## Full trace

1. `contractorWeekQuote` composes pool, booked share, remaining %, base rate, quoted rate and index for a service week. The quote is purely seeded; it does not read the farm's own bookings.
2. `hire-contractor.ts#contractorContext` adds the farm's own bookings and standing, and `#tilingRatePerAcre` re-prices with the adjusted remaining. `bookContractor` refuses when the requested crew-days exceed `contractorAvailableCrewDays`.
3. The market tools publish the same strip for 8 weeks (`machinery.ts#contractorMarketView`), and `get_shared_market` publishes the current week per service (`foundation.ts#sharedMarketReport`).
4. Recovery after a refusal: the handler returns `nextAvailableWeek` from `#nextAvailableWeekForService` and a `CONTRACTOR_UNAVAILABLE` notice; `get_contractor_market` shows the strip. No cash is taken on refusal.
5. Consequences of timing that are actually modeled: drainage benefit on soil water from the install day onward; annual maintenance on day 1; blowout rolls each Night (TDI-M3); frozen-ground refusal. Consequences that are not: crop damage from in-season trenching, outlet-readiness ordering.

## Stage findings

- No new High/Medium beyond TDI-H1 and TDI-M3; the timing tension is recorded here as calibration context.
- The unmodeled in-season crop disruption is a realism gap, not a broken mechanic: the prompt's "possibly disrupting a standing crop" has no source path. A conservative fix would refuse tiling on a field with a live standing crop unless an explicit override is passed, or apply a stand-loss effect through `applyFieldOperationCompletion`.
