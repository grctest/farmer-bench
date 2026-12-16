# Findings and fixes - The mechanical weeder (mechanical_weeder)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| MW-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| MW-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| MW-RESISTANCE | Medium | Historical, not re-verified | Mechanical weeding does not change persisted herbicide-resistance state |
| MW-HOE-GATES | Medium | Historical, not re-verified | Row-spacing and closed-canopy refusals are partial |

## MW-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 472500c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 900000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 195750c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 472500c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## MW-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## MW-RESISTANCE - Mechanical weeding does not change persisted herbicide-resistance state

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Skipping a chemical pass in favour of cultivation does not lower the persisted same-mode resistance record, so the resistance-treadmill benefit of mechanical control is not modelled.

**Evidence.** Prompt note records WEED-01 as open; resistance is stamped by `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass` on spray passes only. Not re-probed.

**Fix.** `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass`

**Regression scenarios.**

- Positive: A season of cultivation in place of a repeated MoA lowers the field's same-mode resistance pressure, and a sprayed field raises it.
- Negative: Cultivation must not erase resistance accrued by a past spray without the documented decay.

## MW-HOE-GATES - Row-spacing and closed-canopy refusals are partial

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The non-row, clean-field and oversized-weed gates exist, but a closed canopy or an incompatible row spacing is not consistently refused before the pass.

**Evidence.** Prompt note records HOE-01; activation gates are in `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`. Not re-probed.

**Fix.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`

**Regression scenarios.**

- Positive: A closed-canopy or mismatched-spacing order is refused with a specific code and an enabling tool.
- Negative: An open-canopy row crop with matching spacing still books normally.

Back to the [pack index](README.md).
