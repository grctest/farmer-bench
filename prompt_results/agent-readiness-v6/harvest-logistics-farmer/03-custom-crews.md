# Stage 3 — Custom crews

**Gate verdict: partial.** `hire_contractor` is a real capacity-bounded booking with overlap checks, Night settlement, deferral, cancellation and expiry, and (for hand crops) `manage_harvest action=crew` gates the harvest order. The `manage_harvest` crew record itself has no cancellation, no year stamp and no expiry, and the two crew systems do not share an overlap calendar.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public tools | `manage_harvest action=crew` (`tools/registry/harvest-logistics.ts:53-90`); `hire_contractor` (`tools/registry/machinery/hire-contractor.ts:190`); `cancel_contractor_booking` (`tools/registry/machinery.ts:1955`) | source-verified |
| manage_harvest handler | `bookCustomCrew` (`engine/harvest-logistics.ts:117`) | source-verified |
| manage_harvest cost | `max(CUSTOM_CREW_COST_CENTS_PER_DAY(45,000) × days, handHarvest costCentsPerAcre × acres)`, debited `contractor_expense`/credited `cash` immediately (`harvest-logistics.ts:149-203`) | source-verified |
| manage_harvest window | `startDay` in `[clock.day, 365]`, integer `days ≥ 1` (`:128-136`); no next-year booking; overlap check across all crew records by day-of-year only (`:140-148`) | source-verified |
| manage_harvest caps | 8 crews (`:137-139`), invariant-checked (`invariants-extra.ts:1028-1058`); no removal path anywhere in the module | source-verified |
| manage_harvest effect | Hand-harvest coverage gate: `handHarvestCrewCovers` matches `cropId`, `crewSize` and `day >= startDay && day < startDay + days` (`registry-work-order-harvest.ts:51-64`), refusing with `HAND_HARVEST_CREW_REQUIRED` otherwise (`:551-575`) | source-verified |
| hire_contractor capacity | `bookContractor` (`engine/contractor-capacity.ts:354`) against the seeded pool (`contractorPoolCrewDays`, `:121`); offered price cannot create crews; `CONTRACTOR_UNAVAILABLE` with a verified `nextAvailableWeek` (`:396-430`) | source-verified |
| hire_contractor overlap | Future path refuses `WINDOW_OVERLAP` against `state.scheduled` contractor items of the same service and field (`hire-contractor.ts:425-456`); comparison uses day-of-year only while `bookingYearIndex` is computed (`:483-487`) | source-verified |
| hire_contractor immediate | Charges once, performs the field effect synchronously (`applyCropWorkOrderCompletion`/`applySprayWorkOrder`/`applyFieldOperationCompletion`, `hire-contractor.ts:967-1081`), reports `fuelCents: 0`, `wearHours: 0`, `machineId: null` (`:1171-1173`) | source-verified |
| hire_contractor deferred | Future/bookOnly adds a `contractor_booking` scheduled item with `dueYearIndex` (no cash yet, `:661-694`); Night `settleDueContractorBookings` charges once with a notice guard and applies the field effect (`engine/coop-system.ts:963-1277`), called from `engine/labor-system.ts:847` | source-verified |
| Cancellation/expiry | 25% forfeiture `CONTRACTOR_CANCELLATION_PCT` (`contractor-capacity.ts:102`), `cancellationPenaltyFromCostCents` (`:472`), `settleBookingForfeiture` once (`coop-system.ts:578-636`); stale/window-missed/3-deferral expiry (`:987-1040`) | source-verified |
| Capacity release | Settled/cancelled/expired bookings are filtered out of `state.scheduled` (`coop-system.ts:615-617`, `:1256-1258`, cancel `machinery.ts:1990`) | source-verified |
| Executable field work | Deferred harvest/spray/plant bookings do run field effects at Night (`coop-system.ts:1136-1217`); recorded-only services (hauling/trucking/baling) only move crew-days and charge | source-verified |
| Ledger/NAV | All charges post balanced entries; `contractor_expense` (or `structures` for tiling) vs `cash` | source-verified |
| Gate verdict | Partial — V33-05, V33-06, V33-07 | source-verified |

## Findings in this stage

- **V33-05 (Medium)**: `manage_harvest` crew bookings are charged immediately, never expire, carry no year, and cannot be cancelled or refunded; the overlap check compares day-of-year across years, and `handHarvestCrewCovers` also ignores the year, so a year-0 booking can satisfy a year-1 hand harvest for free while stale records exhaust the 8-booking cap.
- **V33-06 (Medium)**: `bookCustomCrew` and `hire_contractor` keep separate calendars; a `manage_harvest` crew and a contractor booking can overlap on the same field and days with no cross-check.
- **V33-07 (Low)**: the `hire_contractor` future-booking overlap check ignores `dueYearIndex`/`bookingYearIndex` (`hire-contractor.ts:425-456` vs `:483-487`), so a next-year booking is compared against this-year bookings by day number.
