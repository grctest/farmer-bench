# Findings and fixes - The potato planter (4-row) (potato_planter_4row)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| PP-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| PP-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| PP-CAL-DEBT | Medium | Open | A new planter is calibration-overdue from day 0 |
| PP-ORDER-RATE | Low | Historical, not re-verified | Published order rate is the catalog ac/h, before condition scaling |

## PP-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 1365000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 2600000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 565500c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 1365000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## PP-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## PP-CAL-DEBT - A new planter is calibration-overdue from day 0

**Severity:** Medium  
**Status:** Open

**Claim.** A newly acquired potato planter has no calibration record and `calibrationOverdue` treats a missing record as overdue, so the first planting is penalised until calibrated.

**Evidence.** Source-verified: `src/farmbench/engine/calibration.ts#calibrationOverdue` returns true for a null last-calibration ordinal.

**Fix.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`

**Regression scenarios.**

- Positive: A new planter's status says calibration is required, and after one calibration the planted population matches the target.
- Negative: An uncalibrated planter still produces a worse stand than a calibrated one.

## PP-ORDER-RATE - Published order rate is the catalog ac/h, before condition scaling

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** The order readout quotes the catalog 3 ac/h while the scheduler later applies the condition-based work-rate factor, so the agent can over-plan acres for a worn implement.

**Evidence.** Prompt note records PLANTER-01 as Low; the readout is `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` and the factor is `src/farmbench/engine/machinery.ts#machineWorkRateFactor`. Not re-probed.

**Fix.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`

**Regression scenarios.**

- Positive: The booking readout shows the condition-scaled rate and matches the hours the scheduler actually charges.
- Negative: A full-condition machine's readout is unchanged.

Back to the [pack index](README.md).
