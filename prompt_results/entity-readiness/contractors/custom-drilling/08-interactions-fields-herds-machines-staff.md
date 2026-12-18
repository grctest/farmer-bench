# Stage 8 — Interaction with fields, herds, machines and staff

Run basis: see [README.md](README.md). **Not runtime-probed.**

## Verdict: Partial

The booking and the enabling plant are tied to a real field, and the plant writes only that field's
(zone) stand while respecting rotation history and real seed inventory. The central interaction is
missing: booked crew-days do not substitute for a machine, an operator or scheduler capacity. When an
owned planter performs the plant, the farm pays both the owned machine's fuel/wear/labour and the
contractor's locked cost.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| Booking consumes a real `fieldId` | handler finds the field; `ScheduledItemState.supplierId = fieldId`; invariant `assertScheduledItems` re-checks the field exists | source-verified | Pass |
| Phase M/A/E | `hire_contractor` and `cancel_contractor_booking` phase `M/A/E` | source-verified | Pass |
| `plant_field` changes only that field's stand | whole-field completion writes `field.cropStand`; zoned commits write only the committed zone stands (`src/farmbench/engine/crop-zone-commit.ts`) | source-verified | Pass |
| Hired crew-days substitute for an unavailable owned drill/operator | no contractor read in `src/farmbench/engine/scheduler/capacity.ts`, `#bindRunnableCropWorkOrder`, `#activateOperationWorkOrder` or `#machineCapabilityVerdict`; `plant_field` requires a bound plant-capable machine and operator | source-verified | **Fail** — CD-02 |
| No double-counting of labour | the plant order still consumes an operator's daily hours/fatigue while the booked crew-days are charged separately | source-verified | **Fail** (labour is paid twice) — CD-02 |
| No double-counting of machine cost | a successful drill booking plus an owned planter pass pays contractor rate × acres **and** the planter's fuel/wear | source-verified | **Fail (economic)** — CD-02 |
| Preceding-crop rotation memory respected | `collectPlantingWarnings`, `rotationAcceptance`, `unharvestedCarryoverFitnessFactor` in the plant path | source-verified | Pass |
| Seed inventory respected | `requireSeedInventoryForPlantOrder` / `consumeSeedInventoryForPlantOrder` | source-verified | Pass |
| Distinct from `plant`, `till`, `tiling`, `combine_harvest` | separate `ContractorService` ids, separate `BASE_RATE_CENTS`/`BASE_POOL_CREW_DAYS`/`PEAK_WEEK`; `drill` and `plant` deliberately share the `plant` operation and `plant_field` enabling tool | source-verified | Pass |
| Herds unaffected | no livestock read/write in the booking or settlement path | source-verified | Pass (not applicable) |

## Full trace

1. `hire_contractor {service:'drill', fieldId:'F-001', startDay}` → field lookup → acres = field.acres
   → `bookContractor` → scheduled booking. No machine, operator or labour interaction.
2. `plant_field {fieldId:'F-001', cropId, seedUnits, bookingId}` → booking gate → plant order.
3. Activation: `maybeActivateCropWorkOrder({requireRunnable:true})` →
   `bindRunnableCropWorkOrder` picks a free owned machine and operator →
   `activateOperationWorkOrder` verifies the machine carries `plant` (or an attached implement does).
   The booked crew-days are not consulted at any point.
4. Scheduler dispatch works the order and consumes the operator's hours and the machine's fuel/wear.
5. Night: `settleDueContractorBookings` charges the booking's locked cost and +2 standing because
   the bound plant order exists.
6. Persisted: the stand on the field/zone; the booking removed after settlement; the reputation
   record updated.
7. Observation: `contractor.bookings[].enablingApplied` becomes true only for a complete bound order;
   field status shows the stand.

## Findings

- CD-02 (High): no substitution of crew-days for machine/operator/capacity; labour and machine cost
  are double-paid.
- CD-12 (Medium): a queued or failed plant order leaves the booking in limbo.
