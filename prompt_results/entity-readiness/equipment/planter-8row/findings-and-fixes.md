# Findings and fixes - The 8-row planter (planter_8row)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| PL8-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| PL8-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| PL8-NEW-CAL-DEBT | Medium | Historical, not re-verified | A new planter is calibration-overdue from day 0 |
| PL8-OPTION-ONLY | Medium | Historical, not re-verified | No-till planting is only reachable through a factory option |

## PL8-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 945000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 1800000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 391500c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 945000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## PL8-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## PL8-NEW-CAL-DEBT - A new planter is calibration-overdue from day 0

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A newly bought planter has no persisted calibration record, and `calibrationOverdue` treats a missing record as overdue from day one, so the first planting is penalised until the agent spends the 1 h calibration.

**Evidence.** Source-verified basis: `src/farmbench/engine/calibration.ts#calibrationOverdue` treats a missing record as overdue. Prompt note records NEW-CAL-DEBT as Medium. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries (stamp acquisition-day calibration)`

**Regression scenarios.**

- Positive: A newly acquired planter either starts calibrated or its status says calibration is required before first use, and the first planted stand matches the requested population.
- Negative: An overdue planter must still be worse than a calibrated one, so the fix cannot erase the calibration mechanic.

## PL8-OPTION-ONLY - No-till planting is only reachable through a factory option

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A `till` order on a no-till field is refused, but the no-till coulter exists only as a priced factory option on the planter; without it the agent cannot plant no-till ground even when the field is otherwise ready.

**Evidence.** Prompt note records option-only no-till coulter as Medium; the option validation is in `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` and the no-till refusal in `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`

**Regression scenarios.**

- Positive: A planter fitted with `no_till_coulter` can plant on a no-till field, and one without it gets a refusal naming the option.
- Negative: Fitting the option must not bypass traffic or seedbed quality gates.

Back to the [pack index](README.md).
