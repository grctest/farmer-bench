# Stage 3: Custom crews — harvest-logistics-farmer

## Stage verdict

Partially functional (fixed-cost booking real; future booking settlement dead — source-verified)

## Scope

`manage_harvest action=crew` fixed-price non-overlapping record versus `hire_contractor` with `startDay`/`bookOnly`; cash, overlap, horizon, capacity, cancellation and executable work.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_harvest` (field_work, M/A/E) and `hire_contractor` / `cancel_contractor_booking` (machinery, M/A/E) — distinct single entries | source-verified |
| Provider schema / fallback / aliases | `crewId`, `startDay`, `days`; `hire_contractor` reads startDay/endDay/bookOnly/cancellationPct and validates the published 25% term | source-verified |
| Dispatcher validation | Phase/domain and `externalLaborAllowed` gating in `availableToolsForState`/`invokeToolCore`; `startDay` must be a safe integer 1..365 and `endDay` >= startDay | source-verified |
| Handler | `registry/harvest-logistics.ts` case 'crew' → `bookCustomCrew`; `registry/machinery.ts#hire_contractor` immediate path → `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` and a ledger posting | source-verified |
| Engine mutation | `bookCustomCrew` posts an immediate `contractor_expense`/`cash` entry; `hire_contractor` bookOnly writes a `contractor_booking` scheduled item with `lockedCostCents`; immediate hire runs synthetic harvest/till work | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` exists but has no caller; `settlementSweepsNight` omits it; `upcomingObligationItems` lists `contractor_booking` on the payable wall | source-verified |
| Persisted state / invariants | `extendedSystems.harvestLogistics.crews` bounded to `MAX_CUSTOM_CREWS=8`; `state.scheduled` booking items have unique ids; invariants cover both | source-verified |
| Observation / alert | Bookings appear in `Observation.contractor.bookings` and as near-term payable/deadline items (`observe-views.ts` filters `kind === 'contractor_booking'`) | source-verified |
| Ledger / NAV / scoring | Immediate charge posts once; future booking is counted as an obligation in `outstandingObligationsCents`/`computeNav` but never settles to cash | source-verified |

## Positive path

`manage_harvest {action:'crew', crewId:'C1', startDay:120, days:3}` posts 135000c, stores a bounded window record; a non-overlapping second window and `hire_contractor {startDay:200, bookOnly:true}` write scheduled items that appear on the payable wall and in the contractor observation.

## Negative / guard path

Overlapping window returns `SLOT_FULL`; insufficient cash returns `INSUFFICIENT_FUNDS`; `hire_contractor` against a fully booked week returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`; a caller-supplied `cancellationPct != 25` is rejected with the published value.

## Exact source citations

- src/farmbench/engine/harvest-logistics.ts#bookCustomCrew
- src/farmbench/engine/contractor-capacity.ts#bookContractor
- src/farmbench/tools/registry/machinery.ts#hire_contractor
- src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking
- src/farmbench/engine/coop-system.ts#settleDueContractorBookings
- src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight

## Evidence labels

**source-verified** for all registry, handler, mutation, Night, observation and scoring rows; **historical** for any prior `agent-readiness*/` lead; **committed-artifact** for the published reference baseline. No row is **runtime-probed**: no dispatcher run, test, script, provider or seed probe was executed.

## Stage-specific findings


- **H-33-1 (High)** — Future contractor scheduled items have no Night settlement caller.
- **M-33-4 (Medium)** — `manage_harvest` crew posts cost but creates no executable field work and bypasses contractor capacity.
