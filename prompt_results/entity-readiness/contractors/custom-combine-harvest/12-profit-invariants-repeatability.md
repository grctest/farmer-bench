# Stage 12 - Profit, invariants and repeatability

**Gate (Repeatable and economical):** a fixed-seed 365-day harvest reconciles through quote, booking, penalty or honour, locked cost, grain delivered and NAV; a second season proves pool reseeding, standing and quote history are durable; guard paths fail safely (peak starvation, immature stand, 0% capacity, wrong phase, cancellation); technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Pool reseeds by year | `contractorPoolCrewDays` and `contractorBookedShare` include `yearIndex` in both the day coordinate and the phase coordinate (`contractor-capacity.ts:142-196`); the entity test pins a different pool for week 30 in years 0 and 1 (committed artifact) | source-verified / committed-artifact |
| Standing is durable | Reputation lives in farm state and is re-read on every booking (`hire-contractor.ts:144-153`) | source-verified |
| Quote history is reproducible, not persisted | `contractorWeekQuote` is a pure function of seed/service/week/year; nothing about past quotes is stored | source-verified |
| Guard: peak starvation | Returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` (`contractor-capacity.ts:418-435`) | source-verified |
| Guard: immature stand | Immediate refuses; booked defers (`hire-contractor.ts:846-860`; `coop-system.ts:1060-1085`) | source-verified |
| Guard: 0% capacity | `bookContractor` returns the code; `contractorRate` throws `RangeError` only on a direct call (`commercial-helpers.ts:20-22`) | source-verified |
| Guard: wrong phase | Tool phase + dispatcher veto | source-verified |
| Guard: cancellation | 25% + (-3), once (`coop-system.ts:740-816`) | source-verified |
| Second season repeatability | Bookings are removed on settlement; the pool reseeds; **but booking ids restart from the free sequence each time** (`hire-contractor.ts:613-621`) and the settlement guard is keyed on the id-notice (`coop-system.ts:1154-1155`) | source-verified |
| 365-day reconciliation | Not executed. Source-only: NAV counts cash, inventory and the booked payable (`scoring.ts:790-860`, `:1554-1586`); the harvest ledger and contractor fee both post; but the default zoned farm cannot reach the harvest loop at all (CCH-C1) | not re-probed |
| Economic viability | The rate curve is 3,500-8,750c/acre with a 25% cancellation term; whether a seed's harvest value exceeds that cannot be established without running the season | not established |

## Source-derived impossibilities (not runtime claims)

1. On the default zoned opening, no tool-planted crop ever sets `field.cropStand`; `hire_contractor combine_harvest` therefore can never harvest it, and a booking can never settle (CCH-C1).
2. Two immediate whole-field combine harvests in one run mint the same lot id `L-WO-CONTRACTOR-HARVEST`; the dispatcher's `assertStateInvariants` rejects the second (§ `assertUniqueIds`), so a second harvest requires selling the first lot (CCH-H7).
3. A booked harvest of a perennial stand is cut and deferred in the same Night, so its locked cost is never posted and the 25% forfeiture follows (CCH-C2).

## Trace

- **Tool/schema:** full `hire_contractor` -> `settleDueContractorBookings` -> `applyCropWorkOrderCompletion` -> `scoreFarmRun` loop.
- **Registration/availability predicate:** machinery M/A/E, external labour allowed.
- **Handler:** `hireContractorToolEntry.invoke`, `settleDueContractorBookings`.
- **Engine mutation:** stand, inventory, ledger, reputation, scheduled items.
- **Scheduler/Night caller:** labor Night pass.
- **Persisted state/invariants:** all of the above plus unique ids, cash/ledger, scheduled items.
- **Observation:** contractor slice, harvest summary, NAV breakdown.
- **Ledger/NAV settlement:** contractor expense/cash, inventory asset, booking payable.
- **Exact source symbols:** `contractorPoolCrewDays`, `contractorBookedShare`, `hireContractorToolEntry`, `settleDueContractorBookings`, `applyCropWorkOrderCompletion`, `scoreFarmRun`, `assertStateInvariants`.
- **Evidence class:** source-verified; runtime behavior not re-probed.

## Assessment

Technical support: **Partially functional**. The first whole-field harvest works on a non-zoned stand, but the default farm cannot reach it, a second harvest collides on the lot id, a perennial booking leaks its cost, and second-season booking ids recycle into settlement guards. Guard paths themselves are specific and non-destructive.

Economic: **Not established**. The pricing curve and cancellation term are fully priced and a peak-week booking can be forced to fail at 0%, but no source-only argument or single seed proves the service profitable; the maturity window, delay losses, forfeiture risk and the divergences above all move the result.
