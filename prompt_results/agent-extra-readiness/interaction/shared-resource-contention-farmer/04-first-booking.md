# Stage 4 — First booking

**Question:** Does `bookContractor` commit a reservation and deduct crew days from the shared pool — real state mutation and settlement, not a no-op or notice-only result?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity` (79–87): "bookContractor reserves crew days against contractorPoolCrewDays", posted via `applyContractorBookings`; `CONTRACTOR_CANCELLATION_PCT = 0.25` is forfeited on a locked booking cancelled before use. `lat.md/scheduler.md#Contractor service contracts` (184): hires require whole acres, and `settleDueContractorBookings` defers unperformed work.

## What works

- **Capacity check is real.** Both paths call `bookContractor` (`hire-contractor.ts:546` and `:716`); the function returns `CONTRACTOR_UNAVAILABLE` with a bookable `nextAvailableWeek` when the request does not fit (`contractor-capacity.ts:401–435`, `nextWeekWithCapacityFor` at 254–280).
- **Future/`bookOnly` path commits a reservation.** `hire-contractor.ts:641–673` appends a `contractor_booking` item to `state.scheduled` with `quantity: crewDays`, `unit: 'crew-days'`, `weekIndex`, `amountCents: lockedCostCents`, `ratePerAcreCents`, `dueYearIndex`, `effectKind: 'recorded_only' | 'field_effect'`, and a written `contractorSpec` (service, field, week, crew days, acres, start/end day, rate, optional boundary/grade/crop/seed intent). This is the durable drawdown record consumed by stage 3.
- **Immediate path performs real work and settlement.** For mature harvest it applies a synthetic contractor combine work order through `applyCropWorkOrderCompletion` (`hire-contractor.ts:861–994`); for spray it consumes inventory and writes field state through `applySprayLabelChecks` + `applySprayWorkOrder` (995–1169); for tiling and till it applies real field effects (1170–1210). It then posts a balanced `contractor_expense`/`cash` ledger entry (1211–1223), appends a completed work order with a persisted id sequence (1227–1272), and moves contractor reputation +2 (1262–1276). It is not notice-only.
- **Price cannot buy capacity.** Over-market offers are echoed in `ignoredArgs` and charged at the published quote (`hire-contractor.ts:580–612`, `748–776`); under-quote offers are refused. Whole acres are enforced (349–372); `tiling` rate is state-derived (`tilingRatePerAcre`, 155–170).

**Live caller chain (future reservation):**
`hire_contractor` tool (`registry.ts:189` → `machineryToolEntries` → `hireContractorToolEntry`) → future branch (`hire-contractor.ts:379`) → `bookContractor` (`hire-contractor.ts:546`) → `state.scheduled` append (`hire-contractor.ts:674–678`) → `bookedCrewDaysForWeek` (`hire-contractor.ts:113`) on the next booking → Night `settleDueContractorBookings` (`coop-system.ts:1138`, called from `labor-system.ts#runNightDomainPasses` per `lat.md/finance-night.md:55`).

## What is broken or missing for the agent

- **F1 — the immediate path deducts cash but never records the crew-day deduction.** No `contractor_booking` row is created (`hire-contractor.ts:714–1316`; only work orders at 1271). So the "reservation" exists only for future bookings. Two immediate hires of the same service/week on two enterprises/fields both see the same (NPC-only) availability. See `findings-and-fixes.md#F1`.
- **F8 — the docs overstate the helpers.** `lat.md/machinery-labor.md:81` says `applyContractorBookings` "posts the bookings" and `bookContractor` "reserves crew days"; in source, `applyContractorBookings` (`contractor-capacity.ts:503–515`) is a pure percentage calculation and `bookContractor` returns a result object without mutating state. The actual write is the tool handler's `state.scheduled` append. An agent reasoning from the doc may expect the helper itself to persist a reservation. See `findings-and-fixes.md#F8`.
- **F7 — the penalty reported at booking uses locked cost, while the public helper uses rate × crew-days.** Booking response returns `cancellationPenaltyFromCostCents(lockedCostCents)` (`hire-contractor.ts:709–710`); the public `cancellationPenaltyCents(rateCents, crewDays)` (`contractor-capacity.ts:480–491`) computes a different amount because `lockedCost = ratePerAcre * acres` and `crewDays = ceil(acres/10)`. See `findings-and-fixes.md#F7`.

## How to fix

- F1: write a drawdown record for immediate bookings as described in `03-context-feed.md`, without re-triggering full-cost Night settlement.
- F8: reword `lat.md/machinery-labor.md:81` to "`contractorWeekQuote`/`contractorAvailableCrewDays` compute remaining capacity after bookings; the tool handler persists the reservation and the ledger posts the cost".
- F7: make one canonical penalty helper keyed on locked cost and deprecate the rate × crew-days signature in the public API.
