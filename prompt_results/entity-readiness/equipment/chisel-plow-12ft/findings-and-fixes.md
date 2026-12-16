# Findings and fixes - The chisel plow (12 ft) (chisel_plow_12ft)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| CH-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| CH-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| CH-DUP-BUY | Medium | Open | A second buy of a starting-fleet equipment id is not refused |

## CH-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 735000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 1400000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 304500c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 735000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## CH-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## CH-DUP-BUY - A second buy of a starting-fleet equipment id is not refused

**Severity:** Medium  
**Status:** Open

**Claim.** `duplicateEquipmentAcquisition` returns false when the equipment id is in the catalog starting fleet, so the agent can buy a second chisel plow with the same catalog id and no `DUPLICATE_EQUIPMENT` refusal.

**Evidence.** Source-verified in `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition`: `if (opened === true) return false;` precedes the fleet scan.

**Fix.** `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition`

**Regression scenarios.**

- Positive: A second purchase of any already-owned catalog id returns `DUPLICATE_EQUIPMENT` naming `sell_machine`, while distinct ids still buy normally.
- Negative: Buying two different implements in one season must remain allowed.

Back to the [pack index](README.md).
