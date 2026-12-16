# Findings and fixes - The grain truck + trailer (25 short tons) (grain_truck_25t)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| TR-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| TR-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| TR-CAL-SCOPE | Low | Open | Calibration clock covers only twelve machine kinds |
| TR-OPEN-RESALE | Medium | Open | Opening resale stamp exceeds the condition/hours sale quote |
| TR-DIST-FUEL | Low | Historical, not re-verified | Haul fuel uses one-way distance per load |
| TR-QUEUE-IDLE | Low | Historical, not re-verified | Elevator queue wait is a time cost without a posted idle charge |

## TR-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 2100000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 4000000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 870000c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 2100000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## TR-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## TR-CAL-SCOPE - Calibration clock covers only twelve machine kinds

**Severity:** Low  
**Status:** Open

**Claim.** `CALIBRATION_KINDS` prices overdue calibration for twelve kinds; a machine that matches none (for example a bare tractor with no paired implement) gets no calibration consequence at all, so the 'stale calibration' worst case is unreachable for it.

**Evidence.** Source-verified: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` and `#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` requires a catalog-applicable kind.

**Fix.** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`

**Regression scenarios.**

- Positive: Every catalog machine either maps to a calibration kind or its status explicitly says calibration does not apply.
- Negative: A paired implement's overdue calibration must change a persisted outcome, and an unpaired machine must not be able to claim a calibration benefit it never had.

## TR-OPEN-RESALE - Opening resale stamp exceeds the condition/hours sale quote

**Severity:** Medium  
**Status:** Open

**Claim.** The opening truck records 2,200,000c resale at condition 60 / 6,500 h while the condition/hours/haircut appraisal is lower, so NAV and the immediate sale quote disagree.

**Evidence.** Source-verified basis mismatch: `starting_fleet.resale_value_cents` versus `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (`appraisalResaleCents` applies min(0.6, h/5000) wear plus age and a 0.75 haircut).

**Fix.** `src/farmbench/catalog/data/equipment.json (starting_fleet resale_value_cents)`

**Regression scenarios.**

- Positive: Opening NAV and the day-0 sale quote agree within the auction noise band.
- Negative: A hand-stamped resale must not inflate NAV above what the sale path can realize.

## TR-DIST-FUEL - Haul fuel uses one-way distance per load

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** The haul path prices fuel from the reported one-way distance of a load rather than the full out-and-back travel, understating truck fuel cost.

**Evidence.** Prompt note records this as open; `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` is the haul writer and `src/farmbench/engine/machinery.ts#machineFuelBurnL` the pricing helper. Not re-probed here.

**Fix.** `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`

**Regression scenarios.**

- Positive: Two identical loads with different destination distances debit fuel proportionally to round-trip kilometres.
- Negative: A zero-distance local haul must not debit less than a positive-distance haul of the same load.

## TR-QUEUE-IDLE - Elevator queue wait is a time cost without a posted idle charge

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** Queue wait consumes time but is not posted as a machine-hour or labour cost, so waiting at the elevator is cheaper than the physics implies.

**Evidence.** Prompt note records this as open; the receiving path is `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` with per-destination capacity from `receivingCapacityBu`. Not re-probed here.

**Fix.** `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`

**Regression scenarios.**

- Positive: A long queue consumes engine hours or a posted idle fee exactly once.
- Negative: A no-queue delivery must not be charged the idle fee.

Back to the [pack index](README.md).
