# Fridge excursions during a power outage

Covers `lat.md/livestock-systems.md#Preventive herd health` and
`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` (committed-artifact) against
source (source-verified).

## Published values

- `VACCINE_FRIDGE_TARGET_C = 4` and `VACCINE_FRIDGE_EXCURSION_C = 9`
  (`src/farmbench/engine/herd-work.ts:49-50`).
- `vaccineEfficacy(state)` (`src/farmbench/engine/vaccine-efficacy.ts:6`) is
  `max(0, 1 − fridgeExcursions × 0.1)`: ten excursions reach zero, and the value is read
  from `state.extendedSystems.herdWork.fridgeExcursions`, never a caller argument.
- `advanceHerdWorkNight` (`herd-work.ts:617`) calls the fridge check every Night; it
  short-circuits only for a powered farm with no herd-work seam, so an outage always warms
  the fridge even on a farm that never mustered a herd.
- The fridge warms by 4 °C per night toward a 20 °C ambient cap when power is unavailable,
  and an excursion is counted once the temperature reaches the 9 °C threshold
  (`herd-work.ts:602-604`, `:665`).

## Power coupling

`powerAvailable(state)` (grid supply or an automatic-transfer generator with fuel) is the
gate. A running generator with fuel keeps the fridge cold; an outage without backup warms
it. A generator with no fuel therefore feeds the excursion counter through the same state
read as the power panel.

## Observed outcome

Repeated excursions lower efficacy linearly and eventually to zero. The alert
`herdwork:fridge` is emitted while the temperature is at or above the threshold, so a mere
warning is not the only consequence.
