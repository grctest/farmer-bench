# Findings and fixes - The corn-header operator (corn_header_8row)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| CH8-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| CH8-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| CH8-FLEET-RECORD | High | Historical, not re-verified | A header can be bound without an owned, delivered fleet record |
| CH8-SETTINGS | Medium | Historical, not re-verified | Setting windows are not header-specific |
| CH8-LOSS-INPUT | Medium | Historical, not re-verified | Loss input is weather-derived rather than a persisted stand condition |

## CH8-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 1155000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 2200000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 478500c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 1155000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## CH8-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## CH8-FLEET-RECORD - A header can be bound without an owned, delivered fleet record

**Severity:** High  
**Status:** Historical, not re-verified

**Claim.** The configure handler prefers a fleet record but accepts a bare catalog attachment id, so an unowned or undelivered header can be mounted.

**Evidence.** Source-verified path in `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (`fleetMachine?.equipmentId ?? attachmentArg`); prompt note records it as remaining High. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`

**Regression scenarios.**

- Positive: An unowned header is refused and an owned delivered one configures.
- Negative: A header in the fleet but not delivered is still refused.

## CH8-SETTINGS - Setting windows are not header-specific

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** `COMBINE_SETTING_WINDOWS` is shared, so corn and grain headers are judged against identical windows.

**Evidence.** Prompt note records GH-01; constant in `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`. Not re-probed.

**Fix.** `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`

**Regression scenarios.**

- Positive: A corn-specific snap-roll window exists and an optimal corn setting is not flagged on wheat.
- Negative: In-window settings remain accepted for both headers.

## CH8-LOSS-INPUT - Loss input is weather-derived rather than a persisted stand condition

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Lodging and wetness reach loss from generated weather rather than the persisted stand the agent observes.

**Evidence.** Prompt note records GH-03; `src/farmbench/engine/harvest.ts#combineLossFromSettings` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss`. Not re-probed.

**Fix.** `src/farmbench/engine/harvest.ts#combineLossFromSettings`

**Regression scenarios.**

- Positive: A persisted lodged stand raises loss and a clean stand does not.
- Negative: Weather on a later day must not rewrite an already-settled lot.

Back to the [pack index](README.md).
