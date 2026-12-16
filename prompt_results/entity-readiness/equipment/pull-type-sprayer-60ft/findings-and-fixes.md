# Findings and fixes - The pull-type sprayer (60 ft) (sprayer_pull_60ft)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| SP16-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| SP16-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| SP16-BUFFER | Medium | Historical, not re-verified | No chemical/water tank buffer on the pull-type sprayer |
| SP16-OVERLAP | Low | Historical, not re-verified | Overlap waste is charged unconditionally |
| SP16-DRAIN | Low | Historical, not re-verified | Boom drain is keyed to an id substring |

## SP16-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 1155000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 2200000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 478500c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 1155000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## SP16-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## SP16-BUFFER - No chemical/water tank buffer on the pull-type sprayer

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The sprayer has no modelled chemical or water tank, so a short tank cannot queue the job; the agent cannot run dry mid-pass or refill as a real step.

**Evidence.** Prompt note records the missing chemical/water tank buffer as open; the spray settlement is `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`. Not re-probed.

**Fix.** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`

**Regression scenarios.**

- Positive: A spray pass consumes a bounded tank volume and stops with a refill action when it runs out.
- Negative: A full tank must not change the applied rate or the crop effect.

## SP16-OVERLAP - Overlap waste is charged unconditionally

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** `overlapWastePct` is applied even with RTK guidance that should eliminate overlap, so a well-equipped pass pays a waste it did not incur.

**Evidence.** Prompt note records RTK-OVERLAP as open; the factor is `src/farmbench/engine/calibration.ts#overlapWastePct`. Not re-probed.

**Fix.** `src/farmbench/engine/calibration.ts#overlapWastePct`

**Regression scenarios.**

- Positive: A guided pass with RTK charges no overlap waste while an unguided one does.
- Negative: Losing RTK must restore the waste.

## SP16-DRAIN - Boom drain is keyed to an id substring

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** The boom drain/cleanout record is keyed by a substring of the equipment id, so a renamed or attachment-based sprayer can miss its drain key.

**Evidence.** Prompt note records DRAIN-ID as open; the lay-up/drain path is `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`

**Regression scenarios.**

- Positive: Drain state is keyed by machine id and survives a rename or attachment change.
- Negative: A machine without a boom has no drain record.

Back to the [pack index](README.md).
