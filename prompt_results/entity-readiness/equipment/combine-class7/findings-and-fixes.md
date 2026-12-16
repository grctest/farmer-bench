# Findings and fixes - The combine (used class 7) (combine_class7)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| C7-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| C7-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| C7-CAL-SCOPE | Low | Open | Calibration clock covers only twelve machine kinds |
| C7-OPEN-RESALE | High | Open | Opening resale stamp far above the appraisal basis |

## C7-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 4987500c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 9500000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 2066250c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 4987500c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## C7-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## C7-CAL-SCOPE - Calibration clock covers only twelve machine kinds

**Severity:** Low  
**Status:** Open

**Claim.** `CALIBRATION_KINDS` prices overdue calibration for twelve kinds; a machine that matches none (for example a bare tractor with no paired implement) gets no calibration consequence at all, so the 'stale calibration' worst case is unreachable for it.

**Evidence.** Source-verified: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` and `#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` requires a catalog-applicable kind.

**Fix.** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`

**Regression scenarios.**

- Positive: Every catalog machine either maps to a calibration kind or its status explicitly says calibration does not apply.
- Negative: A paired implement's overdue calibration must change a persisted outcome, and an unpaired machine must not be able to claim a calibration benefit it never had.

## C7-OPEN-RESALE - Opening resale stamp far above the appraisal basis

**Severity:** High  
**Status:** Open

**Claim.** The opening combine carries 5,500,000c recorded resale at condition 60 / 4,100 h, while `realisticResaleValueCents` on the same record (full-condition basis 9,166,667c x 0.60 x (1 - 0.60 hours wear - 0.20 age) x 0.75 haircut) is about 825,000c. NAV and the sale quote therefore disagree by roughly 4.7M cents at day 0.

**Evidence.** Source-verified arithmetic over `src/farmbench/catalog/data/equipment.json` starting_fleet (resale 5,500,000, condition 60, hours 4,100) and `src/farmbench/engine/machinery.ts#realisticResaleValueCents` -> `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`.

**Fix.** `src/farmbench/catalog/data/equipment.json (starting_fleet resale_value_cents) with the basis stamped in src/farmbench/engine/scenario.ts`

**Regression scenarios.**

- Positive: Selling the opening combine immediately realizes within a small band of its opening NAV contribution, and the write-down appears once, at the sale.
- Negative: A starting-fleet machine with a hand-stamped resale above its hours/age appraisal must not keep both values in NAV and the sale path.

Back to the [pack index](README.md).
