# Findings and fixes - The grain-header operator (grain_header_20ft)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| GH-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| GH-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| GH-FLEET-RECORD | High | Historical, not re-verified | A header can be bound without an owned, delivered fleet record |
| GH-SETTINGS | Medium | Historical, not re-verified | Setting windows are not header-specific |
| GH-LOSS-INPUT | Medium | Historical, not re-verified | Loss input is weather-derived rather than a persisted stand condition |

## GH-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 1470000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 2800000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 609000c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 1470000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## GH-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## GH-FLEET-RECORD - A header can be bound without an owned, delivered fleet record

**Severity:** High  
**Status:** Historical, not re-verified

**Claim.** Header configuration resolves the header from the catalog when no matching fleet record exists, so a combine can be configured with a header the farm never bought or that has not been delivered.

**Evidence.** Prompt note records GH-03/GH-09 as remaining; the ownership gap is the same `fleetMachine?.equipmentId ?? attachmentArg` path verified in `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`

**Regression scenarios.**

- Positive: Configuring a header that is not in the fleet or not yet delivered is refused with `buy_machine` as the enabling tool.
- Negative: An owned, delivered header still configures normally.

## GH-SETTINGS - Setting windows are not header-specific

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** `COMBINE_SETTING_WINDOWS` is shared across headers, so a grain header and a corn header are judged against identical concave/fan/speed windows.

**Evidence.** Prompt note records GH-01; the constant is in `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`. Not re-probed.

**Fix.** `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`

**Regression scenarios.**

- Positive: Each header has its own published window, and a setting optimal for corn is flagged on small grains.
- Negative: A setting inside the shared window must remain accepted.

## GH-LOSS-INPUT - Loss input is weather-derived rather than a persisted stand condition

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Lodging and wetness enter loss from generated weather rather than the persisted stand state the agent sees, so the priced loss and the observed field can disagree.

**Evidence.** Prompt note records GH-02; loss is `src/farmbench/engine/harvest.ts#combineLossFromSettings` and applied by `src/farmbench/engine/machinery-system.ts#applyCombineLoss`. Not re-probed.

**Fix.** `src/farmbench/engine/harvest.ts#combineLossFromSettings`

**Regression scenarios.**

- Positive: A lodged stand persisted on the field raises header loss, and a clean stand does not.
- Negative: Same-day weather alone must not change the loss of an already-cut lot.

Back to the [pack index](README.md).
