# Stage 4 - Booking, lead time and capacity

**Claim under test:** `bookContractor` scans ahead, rejects a nonexistent field, rejects phases outside M/A/E, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, never lets an offer create capacity, persists the booking, and fails non-destructively at 0%.

## Verdict: Partially functional

Most of the contract holds. Immediate hires do not draw the pool (`SP-02`), readout hints can exceed bookable capacity (`SP-04`), and the documented 9-week scan is 8 weeks (`SP-06`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field | `src/farmbench/tools/registry/machinery/hire-contractor.ts:277-280` | source-verified | Pass |
| M/A/E only | `hire-contractor.ts:196`; `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Integer acres | `hire-contractor.ts:341-354` | source-verified | Pass |
| Whole-field settlement | `hire-contractor.ts:355-364` | source-verified | Pass |
| `crewDays = max(1, ceil(acres/10))` | `hire-contractor.ts:493,702` | source-verified | Pass |
| Offer cannot buy capacity | `src/farmbench/engine/contractor-capacity.ts:354-431` | source-verified | Pass |
| Offer floor | `hire-contractor.ts:578-593,742-763` | source-verified | Pass |
| Booking persisted | `hire-contractor.ts:633-665` | source-verified | Pass |
| 0% is a result, not a throw | `contractor-capacity.ts:396-431`; `hire-contractor.ts:713-734` | source-verified | Pass |
| Physical cap at booking | `contractor-capacity.ts:385-395` | source-verified | Pass |
| Physical cap in hints | `contractor-capacity.ts:238-264`; `src/farmbench/tools/registry/machinery.ts:483-505` | source-verified | Fail (`SP-04`) |
| 9-week horizon | `contractor-capacity.ts:415-417`; `hire-contractor.ts:495-530` | source-verified | 8 weeks (`SP-06`, Low) |
| Immediate drawdown | `hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`SP-02`) |
| Persisted spec start day | `hire-contractor.ts:647-656`; type `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | Undeclared (`SP-10`) |

## Trace

- **Public tool/action.** `hire_contractor`.
- **Registration and availability.** `M/A/E`, external-labour gate.
- **Handler.** Booked branch `:371-700`; immediate branch `:701+`.
- **Engine mutation.** Booked appends one scheduled item; immediate writes none.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** `assertScheduledItems`.
- **Observation and alerts.** Stage 11.
- **Ledger/NAV.** No cash at booking.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `SP-02` (High), `SP-04` (Medium), `SP-06` (Low), `SP-10` (Low).
