# Stage 4 - Booking, lead time and capacity

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Partially functional.** The booking handler validates the field, phase, acreage, crew-day derivation, cancellation term, horizon and rate floor, and it persists a complete booking. But the crew-days it locks are never consumed by the enabling application, an immediate hire bypasses the lock entirely, and `spray_field` accepts an unvalidated `bookingId`.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| Rejects a nonexistent `fieldId` | `state.fields.find` -> `UNKNOWN_FIELD` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:285-288`) | source-verified | Pass |
| Rejects phases outside M/A/E | Entry phase `M/A/E` (`hire-contractor.ts:205`); dispatcher phase gate (`src/farmbench/runner/dispatcher.ts:1178-1192`); cancel also `M/A/E` (`machinery.ts:1989`) | source-verified | Pass |
| Enforces integer acres | `Number.isSafeInteger(requestedAcres)` and `> 0` (`hire-contractor.ts:349-369`); committed test CS-02 (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:149-169`) | source-verified / committed-artifact | Pass |
| `crewDays = max(1, ceil(acres/10))` | `hire-contractor.ts:501` (booked) and `:715` (immediate) | source-verified | Pass |
| A higher offer cannot create capacity | `bookContractor` never reads `offeredRateCents` (`contractor-capacity.ts:363-436`); the handler only validates the offer against the quote and echoes an over-market offer in `ignoredArgs` (`hire-contractor.ts:539-612`, `748-776`); committed test (`tests/contractor-quote.test.ts:122-162`) | source-verified / committed-artifact | Pass |
| 0% remaining is specific and non-destructive | `bookContractor` returns `CONTRACTOR_UNAVAILABLE` (`contractor-capacity.ts:401-435`); `contractorRate` throws the same code at 0 rather than dividing (`src/farmbench/engine/commercial-helpers.ts:16-29`); committed test CS-10 (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:383-389`) | source-verified / committed-artifact | Pass |
| A successful booking persists week/field/acres/service/locked cost | `bookingItem` with `dueDay`, `dueYearIndex`, `productId`, `quantity` (crew-days), `supplierId` (field), `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec` (`hire-contractor.ts:641-673`) | source-verified | Pass |
| `spray_field` can only consume the persisted booking, not a caller-forged value | `spray_field` stores any supplied `bookingId` verbatim (`src/farmbench/tools/registry-work-orders.ts:2285-2287`); Night compares it to a real scheduled item (`coop-system.ts:944-955`) | source-verified | Partial (CSP-06) |
| Locked crew-days are consumed by the application | No code path reads a booking's crew-days when activating or dispatching the spray; `bookingCrewSlots` is the farm's own crew (`scheduler/index.ts:716`) | source-verified | Fail (CSP-01) |
| Immediate hire draws the pool down | Immediate branch appends no scheduled item (`hire-contractor.ts:1261-1316`), so `bookedCrewDaysForWeek` (`hire-contractor.ts:113-140`) never grows from it | source-verified | Fail (CSP-03) |
| Cancellation term fixed at 25% | `CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-capacity.ts:123`); a caller value other than 0.25 is refused (`hire-contractor.ts:470-485`) | source-verified | Pass |

## Full trace

- **Public tool/action and schema**: `hire_contractor` - `service`, `fieldId`, `acres` (optional; defaults to the field's acres), `bookOnly`/`book_only`, `startDay`/`start_day`, `endDay`/`end_day`, `boundaryId`, `grade`, `cancellationPct`, `rateCentsPerAcre`, plus product/rate/lot/bushels/header keys for the immediate branches.
- **Registration and availability**: order 72, `M/A/E`, `available: externalLaborAllowed`.
- **Handler**: `hireContractorToolEntry.invoke` (`hire-contractor.ts:209-1317`), booked branch 379-713.
- **Engine mutation**: appends one `contractor_booking` to `state.scheduled` (`hire-contractor.ts:674-679`); no cash moves at booking.
- **Scheduler/Night caller**: `settleDueContractorBookings` (`labor-system.ts:550-555`, `coop-system.ts:1138-1457`) charges/defers/forfeits at the due day.
- **Persisted state and invariants**: `ScheduledItemState` (`record-state.ts:84-106`); booking cap `FOUNDATION_BOUNDS.maxContractorTerms = 32` (`src/farmbench/engine/state/foundation-seams.ts:16`); `assertScheduledItems` (`invariants-extra.ts:755-773`); NAV payable (`scoring.ts:1565-1575`).
- **Observation/alert**: booking rows in `contractor.bookings` with `weekIndex`, `crewDays`, `lockedCostCents`, `cancellationPenaltyCents`, `enablingApplied` (`observe-views.ts:5431-5505`); till/baling/plant alerts only (`observe-alerts.ts:2898-2976`).
- **Ledger/NAV settlement**: settlement debit `contractor_expense`, credit `cash` (`coop-system.ts:1414-1426`); forfeiture 25% cash or payable (`coop-system.ts:740-816`).
- **Exact symbols**: `hireContractorToolEntry`, `bookContractor`, `ContractorBooking`, `bookedCrewDaysForWeek`, `contractorContext`, `CONTRACTOR_BOOKING_KIND`, `settleDueContractorBookings`.
- **Evidence class**: source-verified; committed-artifact for CS-02/CS-08/CS-10 and the quote tests.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass - booking works for a real field in M/A/E with cash-free locking |
| Executed | Partial - booking persists; the crew-days are never bound to execution |
| Effective | Partial - capacity gates the booking, but not the work |
| Observable/recoverable | Partial - `nextAvailableWeek` and the booking card exist; no spraying alert/hint before forfeiture |
| Settled/durable | Pass - one settlement posting, item removed |
| Repeatable/economical | Partial - the next window can be booked after settlement; cancel-after-use under-prices (CSP-04) |

## Assessment

The booking surface is carefully validated on its own terms. The gaps are all in the coupling to execution: the pool is checked but not drawn by the immediate path (`CSP-03`), the booked crew-days are not what performs the spray (`CSP-01`), the booking id is not validated at `spray_field` while the planting path validates its equivalent (`CSP-06`), and the window is settled at its start day (`CSP-05`). A booking for a day in the past also silently becomes a next-year booking, and next-year bookings are invisible to the per-week drawdown (`CSP-11`).
