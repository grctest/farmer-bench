# Findings and fixes — `combine_harvest` custom hire

Source-only; all findings **source-verified** against current `src/farmbench`. No runtime probe.

## CH-01 — Low: published quote surface is nine weeks, not the documented eight
`machinery.ts#get_machinery_status:715` (`contractorMarketView(state, seed, 9)`), `#get_contractor_market:1979` (`weekCount = 9`), descriptions at `699,1975`; booking horizon `2275-2307` uses `currentWeek+8` (nine weeks inclusive). Fix: align docs/prompt to nine weeks or change both `weekCount` values and the horizon to eight consistently. Positive: both reads publish the same documented count. Negative: a start day beyond the published horizon still returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek`.

## CH-02 — High: catalogless hire charges without harvesting
`machinery.ts:2605-2606` skips the entire harvest/header/quality block when `context.catalog?.crops` is undefined, but the ledger posting at `2942-2954` and reputation at `2998-3011` still run; `effectNote` stays `'recorded'` (`2596`). A caller that invokes the handler without a crops catalog pays 3500–8750¢/acre for no field effect. Fix: refuse with `CATALOG_UNAVAILABLE` before booking when `operation==='harvest'` and `context?.catalog?.crops === undefined`, mirroring the pattern at `machinery.ts:876-884`. Positive: with a catalog, a mature stand is harvested and charged. Negative: without a catalog, no capacity is consumed, no cash moves and the state is unchanged.

## CH-03 — Medium: below-quote rate is rejected only on future bookings
`machinery.ts:2346-2362` enforces `offeredRate >= quotedRatePerAcre` in the `bookOnly` branch; the immediate branch (`2504-2509`) merely echoes the ignored offer and prices from the quote. Prompt stage 7 expects a below-quote rejection generally. Fix: apply the same integer/≥quote check to `offeredImmediateRate` before `2504` (still ignore over-market offers for pricing). Positive: a future or immediate hire at/above quote succeeds. Negative: either path with a below-quote offer returns `VALIDATION_ERROR` with no state change.

## CH-04 — Low: per-acre quote rounding differs from the documented `ceil(rateCents/10)`
`commercial-helpers.ts#contractorRate:27` uses `Math.round`; `machinery.ts:569` publishes `quotedRateCentsPerAcre: quotedRateCents` unchanged. Fix: either implement the advertised dime-rounding in a single helper used by both quote and floor checks, or correct the documentation to whole-cent rounding. Positive: quote and floor check use one rounding authority. Negative: a rate one cent below the published quote is rejected.

## CH-05 — Low: `ContractorBooking.cancellationPenaltyCents` is not 25% of locked cost
`contractor-capacity.ts:277,393` computes `cancellationPenaltyCents(rateCents, crewDays)` = `rate × crewDays × 0.25`, while handlers use `cancellationPenaltyFromCostCents(lockedCost)` (`machinery.ts:2468-2469,3076`). No live caller reads the booking field, but it invites a future mis-charge. Fix: drop the field or document/recompute it from locked cost. Positive: all penalty paths agree on one value. Negative: a legacy high offer cannot alter the forfeiture.

## CH-06 — Medium: compact observation omits harvest booking detail and next tool
`observe.ts#buildObservation:2420-2460` publishes `allowExternalLabor` but no contractor booking slice; `observe-alerts.ts:1613-1691` has `till`, `baling`, `plant` helpers but no `combine_harvest` alert. Fix: add a contractor-booking observation slice (service, field, due week, locked cost, `recordedOnly`, crew days) and a harvest-specific alert naming `advance_one_day`/`cancel_contractor_booking`. Positive: an immature booked harvest shows the gate and next action in observation. Negative: a farm with no contractor bookings emits an empty slice.

## CH-07 — Low: stale prior findings resolved in current source
Prior folder claimed fractional `acres` harness crash, no +2 on settlement, owned-machine wear for hires, unadjusted `get_contractor_market`, unforfeited expiry and year-blind capacity. Current source: integer acreage check `machinery.ts:2156-2166`, Night +2 `coop-system.ts:1171-1198`, zero wear/fuel `machinery.ts:2955-2957,3041-3043`, adjusted quotes `machinery.ts:546-570`, expiry forfeiture `914-962`, due-year-aware bookings `machinery.ts:500-507`. Fix: mark those historical IDs resolved when regenerating the folder. Positive: surviving findings cite live symbols. Negative: none reissued without a current citation.

No source, test, catalog, config or `lat.md/` file was modified.
