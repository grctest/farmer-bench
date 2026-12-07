# Stage 4 — First booking

Does `bookContractor` commit a reservation and deduct crew days from the shared pool?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `hire_contractor` (order 72, phase `M/A/E`, `available: externalLaborAllowed`) |
| Registration/availability | `hire-contractor.ts:190-199` |
| Handler | `invoke` → `bookContractor` (`hire-contractor.ts:536-547`, `701-710`) |
| Engine mutation | appends a `contractor_booking` item to `state.scheduled` (`hire-contractor.ts:664-668`) |
| Scheduler/Night caller | settlement later consumes the schedule |
| Persisted state/invariants | `state.scheduled`, `maxContractorTerms` bound (`hire-contractor.ts:476-485`) |
| Observation/alert | `OK` data with bookingId, lockedCostCents, cancellation penalty |
| Ledger/NAV | locked cost carried on the scheduled item (`amountCents`) |
| Source symbol | `src/farmbench/engine/contractor-capacity.ts:354-431` |
| Evidence class | source-verified |

## Trace

`bookContractor` computes the adjusted remaining percentage, then caps it by the physically free percentage (`contractor-capacity.ts:381-395`), and accepts only when `crewDays <= availableCrewDays` (`:396`). On success it returns a locked `ContractorBooking` at the state-derived rate (`:397-411`). The tool then pushes the booking into `state.scheduled` with `quantity: crewDays` (`hire-contractor.ts:631-668`), which is exactly what `bookedCrewDaysForWeek` reads on the next call (stage 3). So the first booking both reserves and deducts from the shared pool.
