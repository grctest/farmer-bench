# Findings and fixes - The row hoe (row_hoe)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| RH-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| RH-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| RH-RESISTANCE | Medium | Historical, not re-verified | Inter-row hoeing does not change persisted herbicide-resistance state |
| RH-HOE-GATES | Medium | Historical, not re-verified | Row-spacing and canopy refusals are partial |

## RH-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 210000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 400000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 87000c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 210000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## RH-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## RH-RESISTANCE - Inter-row hoeing does not change persisted herbicide-resistance state

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The resistance record moves only on spray passes, so hoeing cannot relieve same-mode resistance pressure.

**Evidence.** Prompt note records WEED-01; `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass` is the spray-only writer. Not re-probed.

**Fix.** `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass`

**Regression scenarios.**

- Positive: A hoe pass lowers same-mode pressure exactly as the published cultivation credit says.
- Negative: A sprayed field still accrues resistance per pass.

## RH-HOE-GATES - Row-spacing and canopy refusals are partial

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A closed canopy or a row spacing the hoe cannot fit is not consistently refused before the order binds.

**Evidence.** Prompt note records HOE-01; the activation gate is `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`. Not re-probed.

**Fix.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`

**Regression scenarios.**

- Positive: A mismatched spacing returns a specific refusal naming the correct implement.
- Negative: A matching row crop still books.

Back to the [pack index](README.md).
