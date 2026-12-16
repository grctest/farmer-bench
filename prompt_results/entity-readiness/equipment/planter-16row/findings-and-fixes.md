# Findings and fixes - The 16-row planter (planter_16row)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| PL16-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| PL16-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| PL16-NEW-CAL-DEBT | Medium | Historical, not re-verified | A new planter is calibration-overdue from day 0 |
| PL16-OPTION-ONLY | Medium | Historical, not re-verified | No-till planting is only reachable through a factory option |

## PL16-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 3412500c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 6500000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 1413750c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 3412500c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## PL16-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## PL16-NEW-CAL-DEBT - A new planter is calibration-overdue from day 0

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A freshly bought 16-row planter has no calibration record and `calibrationOverdue` treats a missing record as overdue, so its first planting is penalised across the full 12.2 m swath.

**Evidence.** Source-verified basis: `src/farmbench/engine/calibration.ts#calibrationOverdue`; prompt note records the item as Medium. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`

**Regression scenarios.**

- Positive: A new planter's status states calibration is required and the first calibrated pass matches the requested population.
- Negative: Skipping calibration still lowers the stand, so the fix cannot delete the mechanic.

## PL16-OPTION-ONLY - No-till planting is only reachable through a factory option

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** No-till ground can only be planted when the planter carries the `no_till_coulter` factory option, a priced configuration rather than a field or agronomy decision.

**Evidence.** Prompt note records this as Medium; option validation is `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`

**Regression scenarios.**

- Positive: The planter's configured options are visible before planting and a no-till refusal names the missing option.
- Negative: The option must not bypass trafficability or seedbed gates.

Back to the [pack index](README.md).
