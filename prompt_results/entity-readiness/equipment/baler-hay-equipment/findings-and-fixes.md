# Findings and fixes - The baler and hay equipment (baler_hay_equipment)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| BH-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| BH-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| BH-DEAD-CAL-BRANCH | Medium | Historical, not re-verified | Parallel baler calibration branch targets a non-existent forage lot |
| BH-WET-FUEL | Medium | Historical, not re-verified | Fuel is burned before a curing windrow is refused |

## BH-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 1837500c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 3500000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 761250c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 1837500c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## BH-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## BH-DEAD-CAL-BRANCH - Parallel baler calibration branch targets a non-existent forage lot

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A second calibration consequence branch in machinery-system.ts looks up a forage lot id `L-<order.id>` that the baling path never mints, so it is dead code and its debit can never apply.

**Evidence.** Prompt note records this as Medium. The live settlement is `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`; the dead branch is in `src/farmbench/engine/machinery-system.ts`. Not re-probed.

**Fix.** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`

**Regression scenarios.**

- Positive: An overdue baler applies its quality debit exactly once through the live forage lot, and the dead branch is removed rather than left as a second authority.
- Negative: A calibrated baler changes no forage quality and no lot is minted by the calibration pass.

## BH-WET-FUEL - Fuel is burned before a curing windrow is refused

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A bale order on a windrow still curing consumes tractor fuel and machine hours before completion refuses it for moisture, so a refusal is not fully non-destructive.

**Evidence.** Prompt note records this as Medium; dispatch burns through `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` and the refusal is at `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`. Not re-probed.

**Fix.** `src/farmbench/engine/scheduler/work-orders.ts#activateWorkOrder`

**Regression scenarios.**

- Positive: A wet windrow is refused at activation or the consumed fuel is returned, and the retry after drying charges fuel once.
- Negative: A dry windrow still consumes the normal fuel for the pass.

Back to the [pack index](README.md).
