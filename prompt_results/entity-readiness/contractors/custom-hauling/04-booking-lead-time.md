# 4. Booking, lead time and capacity

## Scope

Verify booking validation (`fieldId`, phase, integer acres, `crewDays = max(1, ceil(acres/10))`), the 8-week/9-week horizon scan, the no-capacity result, offer non-authority, persisted booking payload, and the persisted recorded-only marker.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `hire_contractor` schema requires `service`/`operation` and `fieldId`/`field_id`; phase `M/A/E`; generated schema admits `acres`, `bookOnly`, `startDay`, `endDay`, `rateCentsPerAcre`, `lotId`, `bushels`, etc. | `src/farmbench/tools/registry.ts:531-534`; `machinery/hire-contractor.ts:231-245` | source-verified |
| **Reachable** | Dispatcher enforces `M/A/E` (`PHASE_NOT_ALLOWED` at Night). External labour gate hides/rejects when disabled. | `src/farmbench/runner/dispatcher.ts:1219-1244`; `registry.ts:1109-1111` | source-verified (committed test pins phase refusal) |
| **Executed** | Handler resolves field (`UNKNOWN_FIELD`), rejects energy sites, validates integer acres (`VALIDATION_ERROR`), caps at field acres (`CAPACITY_EXCEEDED`), sets `acres = field.acres`, computes `crewDays = max(1, ceil(acres/10))`; `bookOnly` validates `startDay` in 1..365, rejects same-day start, computes `endDay` default `min(365,startDay+7)`, checks overlap, `cancellationPct` must equal 0.25, booking cap, start-week horizon, per-week capacity; then calls `bookContractor`. | `machinery/hire-contractor.ts:317-405,411-590,592-699`; `contractor-capacity.ts:382-466` | source-verified |
| **Effective** | Offer price is not a capacity authority: `bookContractor` accepts `offeredRateCents` only for disclosure and never uses it for headcount; handler rejects a below-quote offer and ignores a higher offer. Booking persists `dueYearIndex`, `productId`, `supplierId` (field id), `acres`, `weekIndex`, `ratePerAcreCents`, `amountCents`, `quantity=crewDays`, `contractorSpec` window and `effectKind:'recorded_only'`. | `contractor-capacity.ts:426-446`; `hire-contractor.ts:633-770` | source-verified + runtime-probed |
| **Observable & recoverable** | `CONTRACTOR_UNAVAILABLE` carries `nextAvailableWeek` for exact requested crew-days and writes an actionable notice; invalid fields/acres/rates return `VALIDATION_ERROR`/`UNKNOWN_FIELD`/`CAPACITY_EXCEEDED` without state change; `WINDOW_OVERLAP` names the conflicting booking; `BOOKING_LIMIT_EXCEEDED` reports the max. | `hire-contractor.ts:450-666`; `contractor-capacity.ts:448-465` | source-verified |
| **Settled & durable** | Booking persists in `state.scheduled`; per-week capacity/`bookedCrewDaysForWeek` sees it; a cancelled booking is removed; a Night-settled booking posts once and is removed. | `hire-contractor.ts:119-161,733-770`; `coop-system.ts:1208-1588` | source-verified + runtime-probed |
| **Repeatable & economical** | Fixed-seed probe booked a hauling window and a cancellation; repeat capacity counted `hire_contractor_crew` markers. Horizon has an end-week escape (F-06) and a 8-vs-9-week mismatch (F-07). | probe `bookedHire`, `cancellation`, `horizon` | runtime-probed |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| Missing field rejected | `UNKNOWN_FIELD` in `hireContractorToolEntry` | source-verified | pass |
| Phase M/A/E enforced | `isToolAvailableInPhase`; dispatcher | source-verified | pass |
| Integer acres and width cap | `requestedAcres` checks, `acres = field.acres` | source-verified | pass |
| `crewDays = max(1, ceil(acres/10))` | `hire-contractor.ts:526,831`; `contractor-capacity.ts:394-396` | source-verified | pass |
| Offer cannot create capacity | `bookContractor`; `ratePerAcre = quotedRatePerAcre` | source-verified | pass |
| 0% result is specific/non-destructive | `CONTRACTOR_UNAVAILABLE` result + notice | source-verified | pass |
| Persisted booking fields/effectKind | `bookingItem` in `hire-contractor.ts:746-770` | source-verified + runtime-probed | pass |
| Horizon is 8 weeks not 9 | `candidateQuotes length 8`; `currentAbsoluteWeek+7` | source-verified + committed-artifact | F-07 Low |
| `endDay` can overhang horizon | horizon check only on `startWeek` | source-verified + runtime-probed | F-06 Medium |

## Findings

- **F-06 (Medium)** a booking whose `startDay` is in horizon can set `endDay` beyond the 8-week window (probe accepted days 8..120).
- **F-07 (Low)** the prompt's 9-week scan is implemented/documented as 8 weeks.
- **F-02 (High)** (cross-ref) `bookContractor` omits the NPC share during capacity checks.

## Stage verdict

**Partially functional.** The booking contract, validation, persistence and recorded-only marker are implemented, but the booking capacity can exceed published capacity (F-02) and the long-window horizon gap (F-06) lets a booking reach well past the quoted surface.

