# Findings and fixes - The self-propelled sprayer (sprayer_self_propelled)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| SP-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| SP-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| SP-CAL-SCOPE | Low | Open | Calibration clock covers only twelve machine kinds |
| SP-OVERAPPLY-INVENTORY | Low | Historical, not re-probed | Over-application waste posts cash but not product inventory |

## SP-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 7350000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 14000000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 3045000c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 7350000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## SP-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## SP-CAL-SCOPE - Calibration clock covers only twelve machine kinds

**Severity:** Low  
**Status:** Open

**Claim.** `CALIBRATION_KINDS` prices overdue calibration for twelve kinds; a machine that matches none (for example a bare tractor with no paired implement) gets no calibration consequence at all, so the 'stale calibration' worst case is unreachable for it.

**Evidence.** Source-verified: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` and `#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` requires a catalog-applicable kind.

**Fix.** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`

**Regression scenarios.**

- Positive: Every catalog machine either maps to a calibration kind or its status explicitly says calibration does not apply.
- Negative: A paired implement's overdue calibration must change a persisted outcome, and an unpaired machine must not be able to claim a calibration benefit it never had.

## SP-OVERAPPLY-INVENTORY - Over-application waste posts cash but not product inventory

**Severity:** Low  
**Status:** Historical, not re-probed

**Claim.** An overdue sprayer posts the over-application share as a crop_protection expense, but the applied chemical lot is not shown to be debited by the same share, so the waste is priced in cash without removing inventory.

**Evidence.** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` posts the priced consequence; the product lot debit is not present in that pass. This was carried as SP-10 in the prompt notes and was not runtime-probed here.

**Fix.** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`

**Regression scenarios.**

- Positive: An overdue spray pass debits both crop_protection cash and the applied product lot by the published over-application share, and their cents reconcile.
- Negative: A calibrated pass must change neither, and a retried overdue pass must not double-debit either.

Back to the [pack index](README.md).
