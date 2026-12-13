# Stage 3 - Custom crews

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix - `manage_harvest action=crew`

| Trace field | Value |
|---|---|
| Tool | `manage_harvest action=crew` (`src/farmbench/tools/registry/harvest-logistics.ts:61-100`) |
| Handler | `bookCustomCrew` (`src/farmbench/engine/harvest-logistics.ts:117-204`) |
| Gates | `startDay` integer >= today and <= 365, `days` positive integer (`:128-136`), 8-record cap (`:137-139`), non-overlapping day windows (`:140-148`), cash (`:158-160`) |
| Cost | `max(45000 * days, costCentsPerAcre * acres)` (`:149-157`), posted immediately to `contractor_expense`/cash (`:161-173`) |
| Record | `CustomCrewBooking {id, crewId, startDay, days, costCents, cropId?, crewSize?, hoursPerAcre?, costCentsPerAcre?}` (`:174-188`) |
| Year handling | **none** - no `yearIndex` on the record; overlap and coverage are day-only |
| Scheduler effect | none: `capacityResourcesForState` derives crew from employed workers (`capacity.ts:406-408`), not from these records |
| Gate effect | `handHarvestCrewCovers` requires a matching crop/crew-size/day window before a hand-harvest order can be runnable (`registry-work-order-harvest.ts:173-190,579-608`) |

## Evidence matrix - `hire_contractor`

| Trace field | Value |
|---|---|
| Tool | `hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:193`) |
| Phase | `M/A/E` |
| Capacity | `bookContractor` (`src/farmbench/engine/contractor-capacity.ts:354-430`): regional pool, own drawdown, reputation adjusts priority only and is capped at physical free crew-days; caller offer price is never used for allocation |
| Payment | immediate where `bookOnly` is false; deferred bookings become `scheduled` items settled at Night by `settleDueContractorBookings` (`src/farmbench/engine/coop-system.ts:967-...`, called from `labor-system.ts:563`) |
| Cancellation | `cancellationPenaltyFromCostCents` (25%) (`contractor-capacity.ts:472-487`), applied by `cancel_contractor_booking` (`registry/machinery.ts:1994-2030`) |
| Executable field work | creates a booking/work order per the handler; `bookOnly` deliberately books without executing |

## Verified findings

- **H33-R1 (Medium):** `bookCustomCrew` charges cash and stores a record, but
  the crew never becomes scheduler capacity. A hand-harvest order passes the
  creation gate on the record and is still executed with the farm's own worker
  hours, so the booking is an extra fixed cost rather than bought labour.
- **H33-R2 (Medium):** the same hand-harvest labour is priced twice - at
  booking (`costCentsPerAcre * acres`, `harvest-logistics.ts:149-157`) and at
  completion (`cutLabourCents`, `src/farmbench/engine/crop-completion.ts:1588-1646`;
  zone path `crop-zone-commit.ts:711-735`), with no dedup key linking them.
- **H33-R3 (Low):** crew records have no year stamp. They persist in
  `extendedSystems`, so a year-2 booking is refused as overlapping a year-1
  window, and a year-1 record can satisfy the year-2 hand-harvest gate on the
  same calendar days (`handHarvestCrewCovers`, `registry-work-order-harvest.ts:180-188`).

## Stage verdict

**Partially functional.** `hire_contractor` is a real regional-capacity loop
with Night settlement and cancellation penalties; `manage_harvest action=crew`
is a gated, fixed-cost record that neither supplies labour capacity nor avoids
a second labour charge.
