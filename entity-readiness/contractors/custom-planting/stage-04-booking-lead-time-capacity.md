# Stage 4 — Booking, lead time and capacity (§3.4)

**Stage verdict: Partially functional. Nine-week scan, field and phase gates, integer crew-days and specific `CONTRACTOR_UNAVAILABLE` are source-verified; enabling consumption, integer acres, year-scoped drawdown and persisted spec terms are not. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| `bookContractor` scans 9 weeks ahead via `nextWeekWithCapacity` | `src/farmbench/engine/contractor-capacity.ts#bookContractor` (301–317); `#nextWeekWithCapacity` (177–188) | source-verified | Executed / Observable | pass (with CP-10 caveat on reputation) |
| Non-existent `fieldId` rejected | `src/farmbench/tools/registry/machinery.ts#hire_contractor.invoke` (994–997) `UNKNOWN_FIELD` | source-verified | Reachable | pass |
| Phases outside M/A/E rejected | `machinery.ts` entry `phase:'M/A/E'` (891); `src/farmbench/tools/registry.ts#TOOLS_BY_PHASE` (452–468); `src/farmbench/runner/dispatcher.ts` (1106–1135) | source-verified | Reachable | pass |
| `crewDays = max(1, ceil(acres/10))` | `machinery.ts` (1092, 1193) | source-verified | Executed | pass |
| Integer acres enforced | `machinery.ts` (1001–1009) checks `typeof === 'number'`, `>0`, `<= field.acres` only; no `Number.isSafeInteger` in booked branch (legacy branch does check at 905–908) | source-verified | Executed / Settled | **fail (CP-03)** |
| Higher offer cannot create capacity | `contractor-capacity.ts#bookContractor` (265–318): `offeredRateCents` is typed but never read; availability uses `contractorAdjustedRemainingPct` only | source-verified | Effective | pass |
| `RangeError CONTRACTOR_UNAVAILABLE` at 0% is specific and non-destructive | `contractor-capacity.ts#bookContractor` (301–317) returns a result object (not a throw); `commercial-helpers.ts#contractorRate` (12–14) throws the same code when called directly; tool returns unchanged `state` with `code:'CONTRACTOR_UNAVAILABLE'` (`machinery.ts` 1100–1109, 1201–1210); mapped to `rejected` in `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` | source-verified | Observable / recoverable | pass |
| Booking persists week/field/acres/service/locked cost | `machinery.ts` (1149–1164): `dueDay:startDay` (week = floor((dueDay−1)/7)), `supplierId:fieldId`, `productId:service`, `quantity:crewDays`, `amountCents:lockedCostCents = ratePerAcre×acres` | source-verified | Settled | partial: acres/endDay/grade/boundary not persisted (CP-11/CP-12) |
| Enabling `plant_field` consumes the persisted booking | `registry-work-order-planting.ts#createPlantingWorkOrder` (385–1123) has no booking lookup or `bookingId` | source-verified | Executed | **fail (CP-06)** |
| Booked days drawn down by the right year's bookings | `machinery.ts#bookedCrewDaysForWeek` (105–118) groups only by `dueDay` week, ignoring `dueYearIndex` | source-verified | Effective | **fail (CP-11)** |
| `bookOnly` without `startDay` does not book immediate capacity | `machinery.ts` (971–973, 1033–1034) defaults `startDay` to today | source-verified | Reachable | **fail (CP-07)** |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (phase `M/A/E`) with `service`, `fieldId`, `startDay`, `endDay`, `bookOnly`, `boundaryId`, `grade`, `cancellationPct`, `rateCentsPerAcre` accepted by the generated closed schema (`input-schema-fallbacks.json#tools.hire_contractor`; `registry.ts#fallbackInputSchema` 243–256). `cancel_contractor_booking` (phase `M/A/E`, `bookingId`/`booking_id`/`id`).
- **Registration / availability predicate.** `machinery.ts#machineryToolEntries` order 72 and 72.5; `registry.ts#availableToolsForState` hire gate at 510–512; dispatcher external-labour gate at 967–979.
- **Handler.** `machinery.ts#hire_contractor.invoke` (894–1425): parse service/field (896–899), immediate redirect (974–993), field checks (994–1000), acres check (1001–1009), booking branch (1016–1190), availability call (1093–1099), quote floor (1111–1129), locked cost and booking id (1130–1159).
- **Engine mutation.** Pure helper `contractor-capacity.ts#bookContractor` (265–318) plus state append `state.scheduled` (1160–1164). No cash movement at booking; no stand.
- **Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses` (606–611) → `coop-system.ts#settleDueContractorBookings` (402–515) charges and applies field effect on the due day.
- **Persisted state + invariants.** One `contractor_booking` item per booking; id uniqueness via prefix + sequence (`machinery.ts` 1135–1143) bounded by `FOUNDATION_BOUNDS.maxContractorTerms` (1081–1090). No invariant validates `amountCents` integrality or year scoping (source-verified absence in `engine/state/`).
- **Observation / alert.** `observe.ts#Observation.contractor.bookings` (1503–1513) exposes id/dueDay/dueYearIndex/amountCents; `get_machinery_status` exposes `nextAvailableWeek` after a full week.
- **Ledger / NAV settlement.** No posting at booking (`machinery.ts` 1016–1190). Full cost posts once at Night (`coop-system.ts` 480–492); cancel posts 25% (`machinery.ts` 1459–1475).
- **Exact source symbols.** `machinery.ts#hire_contractor`, `#bookedCrewDaysForWeek`, `#contractorContext`; `contractor-capacity.ts#bookContractor`, `#nextWeekWithCapacity`, `#contractorWeekQuote`; `coop-system.ts#settleDueContractorBookings`; `dispatcher.ts#invokeTool`.

## Findings

CP-03, CP-06, CP-07, CP-10, CP-11, CP-12. Runtime not re-probed.
