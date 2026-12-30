# 04 — Booking, lead time and capacity

## Scope

Verify that `bookContractor` scans ahead through `nextWeekWithCapacity`, that a booking
rejects a nonexistent `fieldId`, rejects phases outside M/A/E, enforces integer acres and
`crewDays = max(1, ceil(acres/10))`, never lets an offered rate buy capacity the seeded pool
does not have, raises a non-destructive `CONTRACTOR_UNAVAILABLE` at 0% remaining, and
persists week, acreage, service id and locked cost for later settlement.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Unknown `fieldId` is refused | source-verified, runtime-probed | `hire-contractor.ts` `UNKNOWN_FIELD`; probe ran only on `F-001` | PASS (source) |
| Booking is M/A/E only | source-verified, runtime-probed | `hireContractorToolEntry.tool.phase = 'M/A/E'`; `isToolAvailableInPhase` blocks other phases; `dispatcher` enforces `PHASE_NOT_ALLOWED` | PASS |
| Integer acres enforced, `acres` defaults to field acres, caller cannot under-price | source-verified, runtime-probed | `hire-contractor.ts` `VALIDATION_ERROR { field: 'acres' }`, `acres = field.acres`; test artifact `CCH-02/CCH-05` | PASS |
| `crewDays = max(1, ceil(acres/10))` | source-verified, runtime-probed | `hire-contractor.ts`; probe booking 40 ac → `crewDays: 4` | PASS |
| Booking persists week, acreage, service and locked cost | source-verified, runtime-probed | probe `scheduled` row: `dueDay: 102`, `productId: combine_harvest`, `weekIndex: 14`, `quantity: 4`, `amountCents: 140000`; `contractorSpec` carries acres/rate/dates | PASS |
| `bookContractor` never lets an offer buy capacity | source-verified | `offeredRateCents` is copied to `offeredRateIgnoredCents` only; capacity check uses the seed; handler refunds only a ≥ quote offer as `ignoredArgs` | PASS |
| `bookContractor` rejects a crew-days request larger than the free pool | source-verified | `crewDays <= availableCrewDays` check before success | PASS |
| `CONTRACTOR_UNAVAILABLE` fires at 0% remaining, non-destructively | source-verified | `bookContractor` returns `{ ok: false, code: 'CONTRACTOR_UNAVAILABLE', ... }`; handler returns the state plus a notice only | PASS |
| `contractorRate` raises `RangeError('CONTRACTOR_UNAVAILABLE')` at 0% | source-verified | `commercial-helpers.ts#contractorRate` guard; quote helpers guard `remaining > 0` before calling | PASS (unreachable through live quote paths) |
| Scan horizon matches the prompt's "9 weeks" | source-verified, runtime-probed | `candidateQuotes = Array.from({length: 8})`; handler guard `absoluteWeek > currentAbsoluteWeek + 7`; probe `machineryStatusWeekCount = 8`; `nextWeekWithCapacityFor` is used, not `nextWeekWithCapacity` | **FAIL — CH-09** |
| Multi-week windows need capacity in every week | source-verified | `hire-contractor.ts` loop over `weekCount` with `perWeekCrewDays + remainder` | PASS |
| Overlapping windows on the same field/service rejected | source-verified | `WINDOW_OVERLAP` scan against `contractorStart/End` absolute days | PASS |
| Reputation does not fabricate crew-days | source-verified, runtime-probed | `contractorAvailableCrewDays` = `min(floor(adjusted%*pool), floor(physicalFree%*pool))`; probe `reputation_capacity` 40/50/60 at score 0/50/100; test artifact `CCH-06` | PASS |
| Booking loop can fill the maximum term slots | source-verified | `FOUNDATION_BOUNDS.maxContractorTerms` guard → `BOOKING_LIMIT_EXCEEDED` | PASS |
| The status code on `get_contractor_market` accepts no caller price | source-verified | schema empty; probe with `{service:'combine_harvest'}` → `VALIDATION_ERROR` (unknown arg) | PASS |

## End-to-end trace

- **Public tool / action / schema**: `hire_contractor` (`service`/`operation`,
  `fieldId`/`field_id`, `bookOnly`/`book_only`, `startDay`/`start_day`,
  `endDay`/`end_day`, `rateCentsPerAcre`/`rate`, `acres`, `boundaryId`, `grade`,
  `cancellationPct`, `cropId`, `seedUnits`, `seedUnit`, `seedLotId`, `headerId`,
  combine-setting keys, `trafficOverride`); `cancel_contractor_booking`
  (`bookingId`/`booking_id`/`id`); `get_contractor_market`; `get_contractor_rate`.
- **Registration and availability predicate**: `TOOL_REGISTRY` (`hire_contractor` order 72,
  `cancel_contractor_booking` 72.5) → `availableToolsForState` (`tool.available =
  externalLaborAllowed`; explicit `registry.ts:1109`).
- **Handler**: `hire-contractor.ts` booking branch (field/phase/acres checks → horizon check
  → multi-week capacity check → `bookContractor` → quote-floor check → `lockedCostCents` →
  `contractorSpec` persisted on the `scheduled` item).
- **Engine mutation**: `contractor-capacity.ts#bookContractor` (pure) plus appending the
  `contractor_booking` scheduled item.
- **Scheduler / Night caller**: `labor-system.ts#runNightDomainPasses` →
  `coop-system.ts#settleDueContractorBookings` consumes the row.
- **Persisted state and invariants**: `scheduled[]` item (`kind: 'contractor_booking'`,
  `amountCents`, `productId`, `quantity`, `supplierId`, `acres`, `weekIndex`,
  `ratePerAcreCents`, `contractorSpec`, `effectKind`); invariants
  `state/invariants-extra.ts#assertScheduledItems` (safe-integer amount/quantity, known
  service id, existing field, unique year/field/instance identity).
- **Observation / alert**: `observe-views.ts` booking rows publish `weekIndex`, `crewDays`,
  `crewDaysByWeek`, `ratePerAcre`, `quotedRatePerAcre`, `lockedCostCents`,
  `standStage`, `remainingCapacityPct`, `cancellationPenaltyCents`; alerts
  `contractor:combine:<id>` publish the due day and the 25% forfeit.
- **Ledger / NAV settlement**: booking itself posts no cash (probe `cashDeltaOnBook: 0`);
  the locked cost is charged at Night settlement.
- **Source symbols**: `contractor-capacity.ts#bookContractor`, `#nextWeekWithCapacity`,
  `#nextWeekWithCapacityFor`, `#contractorAvailableCrewDays`, `#contractorAdjustedRemainingPct`,
  `hire-contractor.ts#hireContractorToolEntry`, `#bookedCrewDaysForWeek`,
  `machinery.ts#cancel_contractor_booking`.

## Stage verdict

**Partially functional.** The lead-time gate, integer-acre enforcement, crew-day derivation,
quote floor, capacity cap and non-destructive refusal all verify. The published booking
horizon is 8 weeks (documented as 9 in the prompt), and `bookContractor` uses the
capacity-aware `nextWeekWithCapacityFor` scan rather than `nextWeekWithCapacity` (`CH-09`).

## Findings

- `CH-09` (Low) — the bookable horizon is 8 weeks, not the 9 weeks stated in the prompt.
- `CH-04` (Medium) — the two `get_shared_market` capacity blocks disagree on the same week
  (so a booker can read a 100% week while the gate sees 45%).
