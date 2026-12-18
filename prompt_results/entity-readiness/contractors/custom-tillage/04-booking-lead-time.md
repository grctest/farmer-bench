# Stage 4 — Booking, lead time and capacity

**Verdict: Partial.** The booked-window path is capacity-checked, persists its terms and is settled at Night; the immediate path skips all of that, and two year-boundary checks are wrong.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 4.1 | `bookContractor` checks the requested week against the seeded pool plus this farm's booked crew-days; on failure it scans the next 8 quoted weeks with `nextWeekWithCapacityFor` and returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` | source-verified | `src/farmbench/engine/contractor-capacity.ts#bookContractor` L363–436; `#nextWeekWithCapacityFor` L254–280 |
| 4.2 | A nonexistent `fieldId` is refused with `UNKNOWN_FIELD` before any booking or cash | source-verified | `hire-contractor.ts` L285–288 |
| 4.3 | The tool is phase-gated to `M/A/E` by the registry and dispatcher | source-verified | `hire-contractor.ts` L205; `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`; `dispatcher.ts` L1178–1192 |
| 4.4 | Acres must be a positive safe integer and not exceed field acres; the charge uses the field's authoritative acreage | source-verified | `hire-contractor.ts` L349–372 |
| 4.5 | Crew-days are `max(1, ceil(acres / 10))` | source-verified | `hire-contractor.ts` L501, L715 |
| 4.6 | A higher offered rate cannot create crew-days; the locked rate is the quote | source-verified | `hire-contractor.ts` L539–612; `bookContractor` L397–417 |
| 4.7 | The booked item persists service, field, week, crew-days, acres, start/end day, rate, locked cost and effect kind; observation reads those fields | source-verified | `hire-contractor.ts` L641–673; `src/farmbench/engine/state/record-state.ts#ScheduledItemState` L64–119 |
| 4.8 | The booking record cap is 32 | source-verified | `hire-contractor.ts` L486–495; `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS.maxContractorTerms` L16 |
| 4.9 | Overlapping bookings for the same service/field are refused | source-verified | `hire-contractor.ts` L438–469 |
| 4.10 | At 0% remaining, `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')`, but `bookContractor` never calls it at 0% and `get_contractor_rate` catches it into a structured code | source-verified | `src/farmbench/engine/commercial-helpers.ts#contractorRate` L16–29; `bookContractor` L401; `src/farmbench/tools/registry/markets.ts` L328–352 |
| 4.11 | The **immediate** path calls `bookContractor` for the current week but persists no booking and therefore draws no crew-days; repeated hires in one week all see the same un-drawn pool | source-verified | `hire-contractor.ts` L714–747 (booking result used only for rate), L1232–1276 (only a work order appended) |
| 4.12 | The 8-week horizon test compares in-year week indices, so a `startDay` earlier than today rolls the booking to next year week 0 and bypasses the horizon | source-verified | `hire-contractor.ts` L496–538 (`startWeek` from `startDay`, `currentWeek` from today, `bookingYearIndex` separately) |
| 4.13 | The overlap test compares `startDay`/`endDay` only, not `dueYearIndex`, so the same window in a different year is falsely refused | source-verified | `hire-contractor.ts` L438–456 |
| 4.14 | `bookedCrewDaysForWeek` splits one booking's crew-days across the weeks its `contractorSpec.startDay..endDay` spans | source-verified | `hire-contractor.ts` L113–140 |

## Full trace

- **Public tool/action and exact schema.** `hire_contractor`; required alternatives `service|operation`, `fieldId|field_id`; optional `acres`, `startDay|start_day`, `endDay|end_day`, `bookOnly|book_only`, `boundaryId|boundary_id`, `grade`, `cancellationPct|_pct`, `rate|rateCentsPerAcre`, crop/seed intent, spray product/rate, haul lot/bushels.
- **Registration and availability predicate.** `hireContractorToolEntry` (order 72), `M/A/E`, `externalLaborAllowed`.
- **Handler.** `hireContractorToolEntry.tool.invoke`.
- **Engine mutation.** Booked: appends one `contractor_booking` scheduled item (no cash). Immediate: field effect + ledger + completed work order.
- **Scheduler/Night caller.** `settleDueContractorBookings` (Night) charges and applies the booking when `dueYearIndex*365 + dueDay <= now`.
- **Persisted state and invariants.** `ScheduledItemState` with `kind: 'contractor_booking'`, `quantity` crew-days, `amountCents` locked cost, `contractorSpec`; validated by `assertScheduledItems`.
- **Observation/alert.** Booking rows (`observe-views.ts` L5432–5505) and till alerts (`observe-alerts.ts#tillBookingAlerts` L2898–2919) publish week, field, acres, rate and penalty.
- **Ledger/NAV.** None at booking; the locked cost is carried as an outstanding obligation in NAV (`src/farmbench/engine/scoring.ts` L1565–1575).
- **Exact source symbol.** `bookContractor`, `nextWeekWithCapacityFor`, `bookedCrewDaysForWeek`.
- **Evidence class.** source-verified; `tests/contractor-quote.test.ts` (committed-artifact) asserts the 8-week horizon refusal but was not run.

## Findings

- **CT-01 (High)** immediate hire never draws down the pool.
- **CT-09 (Low)** horizon check uses the in-year week index.
- **CT-10 (Low)** overlap check ignores the year.
