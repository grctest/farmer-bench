# Stage 4 - Booking, lead time and capacity

**Claim under test:** `bookContractor` scans ahead, rejects a nonexistent field and wrong phases, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, never lets a higher offer create capacity, rejects 0% non-destructively, persists week/field/acres/service/locked cost, and persists recorded-only nature.

## Verdict: Partially functional

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field | `hire-contractor.ts:277-280` | source-verified | Pass |
| M/A/E | `hire-contractor.ts:196`; `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Integer acres | `hire-contractor.ts:341-354` | source-verified | Pass |
| Whole-field settlement | `hire-contractor.ts:355-364` | source-verified | Pass |
| `crewDays` rule | `hire-contractor.ts:493,702` | source-verified | Pass |
| Offer cannot create capacity | `contractor-capacity.ts:354-431` | source-verified | Pass |
| Offer floor | `hire-contractor.ts:578-593` | source-verified | Pass |
| Booking persisted with spec and locked cost | `hire-contractor.ts:633-665` | source-verified | Pass |
| Recorded-only persisted | `hire-contractor.ts:620,643` | source-verified | Pass |
| 0% result not throw | `contractor-capacity.ts:396-431`; `hire-contractor.ts:713-734` | source-verified | Pass |
| Physical cap at booking | `contractor-capacity.ts:385-395` | source-verified | Pass |
| Physical cap in hints | `contractor-capacity.ts:238-264`; `machinery.ts:483-505` | source-verified | Fail (`HU-03`) |
| 9-week horizon | `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530` | source-verified | 8 weeks (`HU-05`) |
| Immediate drawdown | `hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`HU-01`) |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | `HU-08` |

## Trace

- **Public tool/action.** `hire_contractor`.
- **Registration and availability.** M/A/E, external labour.
- **Handler.** Booked branch `:371-700`; immediate `:701+`.
- **Engine mutation.** Booked appends a scheduled item; immediate none.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** `assertScheduledItems`.
- **Observation and alerts.** Stage 11.
- **Ledger/NAV.** No cash at booking.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `HU-01`, `HU-03`, `HU-05`, `HU-08`.
