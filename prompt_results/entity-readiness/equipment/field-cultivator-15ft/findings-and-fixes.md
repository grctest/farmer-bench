# Findings and fixes - The field cultivator (15 ft) (field_cultivator_15ft)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| FC-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| FC-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| FC-DUP-BUY | Medium | Open | A second buy of a starting-fleet equipment id is not refused |

## FC-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 630000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 1200000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 261000c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 630000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## FC-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## FC-DUP-BUY - A second buy of a starting-fleet equipment id is not refused

**Severity:** Medium  
**Status:** Open

**Claim.** Because `field_cultivator_15ft` is in the starting fleet, `duplicateEquipmentAcquisition` short-circuits to false and a duplicate purchase is admitted.

**Evidence.** Source-verified in `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition` (starting-fleet short-circuit).

**Fix.** `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition`

**Regression scenarios.**

- Positive: A duplicate buy returns `DUPLICATE_EQUIPMENT` with `sell_machine` as the enabling tool.
- Negative: A first buy of a non-fleet implement is unaffected.

Back to the [pack index](README.md).
