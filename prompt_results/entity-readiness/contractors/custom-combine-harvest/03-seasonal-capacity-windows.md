# Stage 3 - Seasonal capacity windows

**Claim under test:** the seeded pool (24 base crew-days x 0.85-1.15), the Gaussian booked share around peak week 30 with a 3-week spread, and the 0% cliff make the best and worst hire weeks visible and consequential.

## Verdict: Partially functional

The seasonal curve and the 0% cliff are real and observable. But the agent's own immediate hires never draw the pool down (`CH-02`), so the "starve at the peak" behavior applies only to NPC demand and to booked windows, not to repeated immediate use.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Seeded weekly pool 0.85-1.15 | `src/farmbench/engine/contractor-capacity.ts:121-142` (`contractorPoolCrewDays`, `:141`) | source-verified | Pass - `max(1, round(24 * (0.85 + 0.3*draw)))` |
| Pool keyed per service | `src/farmbench/engine/contractor-capacity.ts:133-139` (service in RNG coordinate) | source-verified | Pass - no shared regional pool |
| Gaussian booked share | `src/farmbench/engine/contractor-capacity.ts:150-175` (`:162-174`) | source-verified | Pass - `exp(-0.5*((week-30)/3)^2) * (0.55+0.45*noise)`, clamped 0..1 |
| Remaining capacity | `src/farmbench/engine/contractor-capacity.ts:178-189` | source-verified | Pass |
| 0% exhaustion is specific | `src/farmbench/engine/contractor-capacity.ts:396-431` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}`; tool converts at `src/farmbench/tools/registry/machinery/hire-contractor.ts:550-571,713-734` | source-verified | Pass - no throw from `bookContractor` |
| `RangeError` is guarded | `src/farmbench/engine/commercial-helpers.ts:20-22`; guarded by `contractor-capacity.ts:338-341` and `hire-contractor.ts:152-159` | source-verified | Pass - only reachable at 0% if a caller asks for a rate |
| Booked share visible before committing | `src/farmbench/tools/registry/machinery.ts:459-509`; `get_machinery_status` `:676-682`; `get_contractor_market` `:1963-1986` | source-verified | Pass |
| Agent's own prior bookings counted | `src/farmbench/tools/registry/machinery/hire-contractor.ts:105-132` (scheduled `contractor_booking` only) | source-verified | Pass for booked windows |
| Immediate hires draw the pool | `src/farmbench/tools/registry/machinery/hire-contractor.ts:701-712` calls `bookContractor` but persists no crew-day item; `:1088-1153` mutate only ledger, cash, workOrders, reputation | source-verified | Fail - repeated immediate hires see the same capacity (`CH-02`) |
| Maturity and capacity reconciled | booked: `src/farmbench/engine/coop-system.ts:1140-1157` (mature defer) vs window forfeiture `:1017-1044`; immediate: mature required at `hire-contractor.ts:833-847` | source-verified | Pass - a green stand is never cut; the window end bounds waiting |

## Trace

- **Public tool/action.** `hire_contractor` (immediate or booked), `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** As stage 1.
- **Handler.** The quote for the target week is `contractorWeekQuote`; the booking decision is `bookContractor`.
- **Engine mutation.** `contractorAdjustedRemainingPct` folds own bookings (`applyContractorBookings`) and standing into the published percentage. No engine state is written by an immediate hire for capacity.
- **Scheduler/Night caller.** Booked items are settled at Night (stage 2 trace).
- **Persisted state and invariants.** Only booked windows persist crew-days on `state.scheduled`; immediate hires persist a completed work order with no crew-day quantity.
- **Observation and alerts.** Eight-week pool, booked crew-days, remaining percentage and index per week; `CONTRACTOR_UNAVAILABLE` alerts point at `get_contractor_market` (`src/farmbench/engine/observe-alerts.ts:3802`).
- **Ledger/NAV.** Rate is a function of remaining capacity; see stage 5.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-02` (High): see [findings-and-fixes.md](findings-and-fixes.md).
- `CH-04` (Medium): the published next week can exceed the physically bookable capacity at trusted standing; see stage 4.
