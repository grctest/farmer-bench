# Findings and fixes - The row-crop tractor (300 hp) (row_crop_tractor_300)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| RT3-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| RT3-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| RT3-SPEED-SCOPE | Low | Open | Catalog travel rating governs switch travel only |
| RT3-CAL-SCOPE | Low | Open | Calibration clock covers only twelve machine kinds |

## RT3-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 8400000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 16000000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 3480000c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 8400000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## RT3-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## RT3-SPEED-SCOPE - Catalog travel rating governs switch travel only

**Severity:** Low  
**Status:** Open

**Claim.** The catalog `working_speed_kph` (30 kph here, 80 kph for trucks) is read by `travelKphFor` switch-travel maths, but field work pace is implement-governed through `physics.ts#planOperation`, so the rating does not set field throughput.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#travelSpeedKphFor` is called for attach/header switch distance; `src/farmbench/engine/physics.ts#planOperation` derives field duration from implement geometry and area rate.

**Fix.** `src/farmbench/engine/machinery.ts#travelSpeedKphFor`

**Regression scenarios.**

- Positive: A machine with a higher catalog speed reaches the field sooner on a switch but does not harvest or till faster.
- Negative: Two machines with identical implements and different catalog speeds must produce identical field-work hours.

## RT3-CAL-SCOPE - Calibration clock covers only twelve machine kinds

**Severity:** Low  
**Status:** Open

**Claim.** `CALIBRATION_KINDS` prices overdue calibration for twelve kinds; a machine that matches none (for example a bare tractor with no paired implement) gets no calibration consequence at all, so the 'stale calibration' worst case is unreachable for it.

**Evidence.** Source-verified: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` and `#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` requires a catalog-applicable kind.

**Fix.** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`

**Regression scenarios.**

- Positive: Every catalog machine either maps to a calibration kind or its status explicitly says calibration does not apply.
- Negative: A paired implement's overdue calibration must change a persisted outcome, and an unpaired machine must not be able to claim a calibration benefit it never had.

Back to the [pack index](README.md).
