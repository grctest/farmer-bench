# Stage 4 — Booking, lead time, and capacity

**Stage verdict: Partially functional.** Field/phase validation, the 9-week scan, quote floor, `crewDays=max(1,ceil(acres/10))`, specific `CONTRACTOR_UNAVAILABLE`, and persisted week/field/acres/locked cost are present. Integer acres is not enforced, and a higher offer cannot create capacity (correct).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 9-week scan via `nextWeekWithCapacity` | `contractor-capacity.ts:303-317`; helper `:177-188` | source-verified |
| Rejects nonexistent field | `machinery.ts:994-997` `UNKNOWN_FIELD`; energy site `:998-1000` `FIELD_IS_ENERGY_SITE` | source-verified |
| Rejects phases outside M/A/E | `machinery.ts:891` phase `'M/A/E'`; `registry.ts:498-517` and `registry-types.ts` `isToolAvailableInPhase` | source-verified |
| Integer acres enforced | **Fails**: `machinery.ts:1001-1009` checks type/positivity/`<=field.acres` only; no `Number.isSafeInteger` | source-verified |
| `crewDays = max(1, ceil(acres/10))` | `machinery.ts:1092` (booking) and `:1193` (immediate) | source-verified |
| Higher offer cannot create capacity | `contractor-capacity.ts:265-273` accepts `offeredRateCents` but never uses it in availability; `machinery.ts:1093-1099` does not pass it | source-verified |
| 0% remaining → specific `CONTRACTOR_UNAVAILABLE` | `contractor-capacity.ts:283-317`; `machinery.ts:1100-1110` | source-verified |
| Booking persists week/field/acres/service/locked cost | `machinery.ts:1149-1164` `bookingItem`: `dueDay`, `dueYearIndex`, `productId=service`, `quantity=crewDays`, `amountCents=lockedCostCents`, `supplierId=fieldId` | source-verified |
| Enabling spray consumes only persisted booking | **Fails** (stage 2): no booking id in any spray work order; `labor-system.ts:558-570` picks any spray order | source-verified |
| Fractionally-priced booking crashes at settlement | `machinery.ts:1130` `ratePerAcre*acres`; `coop-system.ts:480` posts it; `ledger.ts:176` `assertSafeInteger`; `core/money.ts:22-27` throws | source-verified (arithmetic) |

## Full trace

**Public tool/action + exact schema.** `hire_contractor` action `hire_contractor`, phase M/A/E (`machinery.ts:888-894`). Handler keys: `service|operation`, `fieldId|field_id`, `acres`, `bookOnly|book_only`, `startDay|start_day`, `endDay|end_day`, `rateCentsPerAcre|rate`, `cancellationPct`, `boundaryId|boundary_id`, `grade` (`machinery.ts:896-1129`). Exported schema omits most of these (CS-03). `cancel_contractor_booking` (`:1431-1434`) accepts `bookingId|booking_id|id`.

**Registration/availability predicate.** Single registration `machinery.ts:885-1427`; `registry.ts:510` external-labour filter; dispatcher `EXTERNAL_LABOR_DISABLED` gate (`dispatcher.ts:966-979`). `maxContractorTerms` cap 32 (`machinery.ts:1081-1090`; `foundation-seams.ts:16`).

**Handler.** Booking branch `machinery.ts:1016-1191`: validates boundary/grade lengths `:1017-1032`, start/end day `:1033-1064`, cancellation term `:1065-1080`, booking cap `:1081-1090`, computes `startWeek` `:1091`, `crewDays` `:1092`, calls `bookContractor` `:1093-1099`, quote floor `:1111-1129`, locks cost `:1130`, builds unique id `:1131-1143`, persists `:1149-1164`.

**Engine mutation.** `state.scheduled` append only; no immediate ledger posting, no crew-day decrement of a persisted pool (pool is recomputed from seed + prior bookings each call, `contractor-capacity.ts:234-241`).

**Scheduler/Night caller.** `settleDueContractorBookings` on due day (`coop-system.ts:402-514`) via `labor-system.ts:606-611`. If cash insufficient, item dueDay is deferred one day up to 3 times (`coop-system.ts:448-477`), then expires with `CONTRACTOR_BOOKING_EXPIRED` (`:425-447`).

**Persisted state + invariants.** `scheduled` id uniqueness and `dueDay` validated (`invariants.ts:831,942-945,996`); `amountCents` not integer-checked (CS-02). `bookedCrewDaysForWeek` ignores year (CS-08).

**Observation/alert.** `machinery.ts:1166-1189` returns `bookingId`, `startDay`, `endDay`, `dueYearIndex`, `crewDays`, `quotedRatePerAcre`, `ratePerAcre`, `lockedCostCents`, `weekIndex`, `cancellationPenaltyCents`. Observation shows only id/dueDay/amount (`observe-views.ts:2372-2384`). No alert for refusal codes.

**Ledger/NAV settlement.** No posting at booking; full `ratePerAcre*acres` posts once at Night (`coop-system.ts:480-492`). Cancellation posts 25% (`machinery.ts:1459-1475`).

**Findings:** CS-02 (Critical), CS-03 (High), CS-08 (Medium), CS-09 (Medium).
