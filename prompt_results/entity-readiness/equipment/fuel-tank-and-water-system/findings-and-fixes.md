# Findings and fixes - The fuel-tank-and-water-system manager (fuel_tank / water_system)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| FS-YARD-CAPACITY | High | Historical, not re-verified | Yard fuel capacity ignores the persisted tank |
| FS-WATER-THRESHOLD | Medium | Historical, not re-verified | Water-system failure threshold disagrees with the shared structure threshold |
| FS-OPEN-NAV | Medium | Historical, not re-verified | Opening NAV anchors may exceed the cash realisation |

## FS-YARD-CAPACITY - Yard fuel capacity ignores the persisted tank

**Severity:** High  
**Status:** Historical, not re-verified

**Claim.** Refuelling is gated by the module constant `YARD_TANK_CAPACITY_L` (2,000) rather than the persisted tank's existence, condition or capacity, so a damaged or absent tank can still hold a full yard of diesel.

**Evidence.** Prompt note records FS-01 as High; the constant is `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`. Not re-probed.

**Fix.** `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`

**Regression scenarios.**

- Positive: A damaged tank holds less and a repaired one returns to its published capacity, with the bound read from state.
- Negative: A healthy tank's 2,000 L capacity is unchanged.

## FS-WATER-THRESHOLD - Water-system failure threshold disagrees with the shared structure threshold

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The water system fails at a different condition than other structures, so a water point can report failed while the shared structure machinery still treats it as serviceable (or vice versa).

**Evidence.** Prompt note records FS-02; the shared threshold is `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` and the water path is `src/farmbench/engine/water-operations.ts#waterSystemStatus`. Not re-probed.

**Fix.** `src/farmbench/engine/water-operations.ts#waterSystemStatus`

**Regression scenarios.**

- Positive: The water system's serviceable/failed state exactly matches the shared structure threshold and livestock refusal follows it.
- Negative: A sound water system is unaffected.

## FS-OPEN-NAV - Opening NAV anchors may exceed the cash realisation

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The 300,000c tank and 500,000c water-system resale anchors are book values; a condition-priced disposal pays less.

**Evidence.** Prompt note records FS-03; disposal is `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents`. Not re-probed.

**Fix.** `src/farmbench/engine/scenario.ts#STRUCTURES`

**Regression scenarios.**

- Positive: Opening resale equals the day-0 sale quote for both utilities.
- Negative: A flooded utility is still worth less than a sound one.

Back to the [pack index](README.md).
