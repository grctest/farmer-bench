# Findings and fixes - Pull-type sprayer (60 ft)

Severity-ranked; all locations from the current tree.

## S60-01 - Starting-fleet sprayer is calibration-overdue on day 0

- **Severity:** Medium (confirmed as a partial mechanic; mechanism corrected)
- **Location:** `src/farmbench/engine/scenario.ts` (590-618); `src/farmbench/engine/calibration.ts#calibrationOverdue` (304-332)
- **What the prompt claims:** A freshly available sprayer applies the labelled rate.
- **What the source does:** Starting machines have no `calibrationDays`; a missing stamp is "never calibrated", so the 15% over-apply and 7.5% overlap apply to the first spray.
- **Why it matters:** The opening sprayer silently over-applies and wastes chemical, costing cash and crop effect.
- **Exact fix:** Stamp starting-fleet calibration in `scenario.ts`, or treat a machine acquired this season as current.
- **Positive regression:** The first spray uses the labelled rate.
- **Negative regression:** After 180 days it over-applies by 15%.

Re-verified: `scenario.ts:590-615` creates starting-fleet machines without `calibrationDays`; `calibrationOverdue` returns true for a missing stamp (`calibration.ts:317-318`) (source-verified).

**Corrected:** the consequence does not reach the first spray. Both spray consumers short-circuit on an undefined stamp: `machinery-system.ts:1195-1205` skips every non-plant/bale order when `machine.calibrationDays === undefined`, and `crop-operations.ts:833-846` applies the over-rate only when `boundMachine.calibrationDays !== undefined`. So a never-calibrated sprayer applies the labelled rate with zero overlap waste, and the overdue debit starts only after the machine has been calibrated once and then lapses 180 days. The defect is the inverse of the original claim: a fresh/never-stamped sprayer is exempt instead of penalised.

**Fix assessment:** Needs improvement. Stamping the starting fleet (or treating acquisition day as calibration, as `deliveredCalibrationDays` already does for bought machines at `registry/machinery.ts:1231-1232`) is right, but do not simply delete the undefined guard in `machinery-system.ts`: other calibration kinds rely on the legacy "no seam, no consequence" path (`:1196-1204`). Regression: first spray at the labelled rate; after 180 days, over-apply 15% and overlap 7.5%.

## S60-02 (Medium -> Low) - Boom drain at lay-up is keyed to an equipment-id substring

- **Severity:** Low (was Medium)
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (2450-2451, 2487, 2500-2502)
- **What the prompt claims:** Residual chemical/water is handled by a real drain or cleanout at lay-up.
- **What the source does:** Drain and `sprayerLayUp` fire only when `machine.equipmentId?.includes('sprayer')`. It works for `sprayer_pull_60ft` but is fragile: a sprayer with a different id, or a catalog rename, silently skips the drain.
- **Why it matters:** A boom could be stored with residue, and there is no capability-based check.
- **Exact fix:** Read the machine's catalog capability (`spray`) or kind (`sprayer`) from the equipment view instead of substring matching.
- **Positive regression:** A spray-capable machine with any id is drained at lay-up.
- **Negative regression:** A non-spray machine is not marked `sprayerLayUp`.

Re-verified: `machinery-system.ts:2450-2451` (`machine.equipmentId?.includes('sprayer') === true && ...`), `:2487` (sprayer lay-up record), `:2500-2502` (`drainSprayerForLayUp` when residue is carried) (source-verified).

**Regrade rationale (Medium -> Low):** every sprayer row in the catalog currently has `sprayer` in its id (`sprayer_pull_60ft`, `sprayer_self_propelled`), so the drain fires for every current unit. This is latent rename fragility, not a current capability failure; Low fits "localized helper drift". The fix is valid as written.

## S60-03 - RTK/overlap waste derived from kit presence, not a persisted lapse state

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1214-1221); `src/farmbench/engine/calibration.ts#overlapWastePct` (359-361)
- **What the prompt/caveat claims:** RTK-OVERLAP remains open: overlap waste is charged unconditionally.
- **What the source does:** Overlap is applied only inside the sprayer-overdue branch and only when the `guidance_rtk_kit` is not installed. I did not find unconditional charging, but the share is keyed to kit presence rather than a persisted RTK lapse, and the same overlap is not applied in the completion-path applied-rate calculation.
- **Why it matters:** Overlap cost and chemical consumption can disagree between the Night posting and the completion debit.
- **Exact fix:** Derive one persisted `rtkLapsed` flag and use it in both `applyCalibrationConsequences` and `applySprayWorkOrderCore`.
- **Positive regression:** With RTK current, overlap is 0 in both paths.
- **Negative regression:** With RTK lapsed, both paths charge 7.5%.

Re-verified: `machinery-system.ts:1214-1221` (kit presence -> `overlapWastePct(!rtkInstalled)`), `:1222-1226` (extra litres use error + overlap), `calibration.ts:359-361`; completion path `crop-operations.ts:830-847` applies over-apply only, never overlap (source-verified).

**Fix assessment:** Valid, but coordinate with NEW-01: the overlap share is currently cash-only and never removed from inventory, while over-apply is charged in both places.

## S60-04 - Cold-season wear multiplier 4 and no 6-night cold cap

- **Severity:** Low (shared)
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (181); `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2534-2605)
- **What the prompt claims:** Cold wearFactor 2 vs 0.5; exposure 8%/night and 6 nights/year.
- **What the source does:** Multiplier is 4; the six-night ceiling is absent.
- **Why it matters:** Documentation drift and unbounded cumulative exposure.
- **Exact fix:** Align the constant/prompt; add a six-night stop.
- **Positive regression:** The 7th cold night changes nothing.
- **Negative regression:** Nights 1-6 lose at most 8%.

Re-verified: `machinery.ts:181`; `machinery-system.ts:449-450` and `:2574-2582` (source-verified). This is one canonical issue shared with potato-planter PP4-03/PP4-04 and roller RL-03 - fix once in the shared helpers.

## S60-05 - Capacity/chemical buffer levels not in the primary observation

- **Severity:** Low
- **Location:** `src/farmbench/engine/observe.ts#buildObservation`
- **What the prompt claims:** The agent sees what it needs before committing.
- **What the source does:** Boom width and chemical/water tank levels are not surfaced in the primary observation; the agent must use inventory/status tools.
- **Why it matters:** Extra calls and a risk of a short-tank surprise.
- **Exact fix:** Add sprayer tank levels and boom width to the machinery observation slice.
- **Positive regression:** Observation reports remaining chemical litres.
- **Negative regression:** A full tank never reports negative remaining.

Re-verified: `observe.ts:3140-3145` publishes only the machine fuel tank (`fuelTankL`); no boom-width or chemical/water level is published (source-verified). Fix valid.

## NEW-01 - Over-application is charged twice and overlap is never deducted from chemical inventory

- **Severity:** Medium
- **Evidence class:** source-verified (no runtime probe)
- **File/symbol:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1222-1252); `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (826-847, 883-919)
- **Why it matters:** On each Night of an overdue spray order the engine posts `(overapplyPct + overlapPct) x hours x areaRateAcH x rateLPerAcre x unitCents` as a `crop_protection` debit / `cash` credit (`machinery-system.ts:1222-1252`). At completion the same order consumes `rateLPerAcre x (1 + overapplyPct) x acres` litres from inventory and posts their value as a second `crop_protection` debit (`crop-operations.ts:830-847, 883-919`). The over-applied litres are therefore expensed twice (inventory value and cash), while the overlap litres are expensed once in cash but never removed from inventory. Chemical accounting and cash disagree in both directions, and the sprayer's real chemical stock is overstated by the overlap share.
- **Exact fix:** Give the extra litres one owner. Preferred: completion consumes the actual applied litres (label x (1 + overapply + overlap)) from inventory and the Night pass posts no cash waste (keep the `SPRAYER_UNCALIBRATED` notice); alternatively completion consumes the label rate and the Night pass owns the whole extra cost. Do not change the shared `overlapWastePct` without updating both call sites.
- **Positive regression scenario:** An overdue spray consumes exactly `rate x (1 + 0.15 + 0.075) x acres` litres and posts one `crop_protection` entry for their value.
- **Negative regression scenario:** A calibrated spray consumes exactly `rate x acres` litres with no waste posting and no `SPRAYER_UNCALIBRATED` notice.

## Enhancement pass summary

Dispositions (all source-verified; no runtime probe):

- S60-01: Corrected - mechanism inverted: never-calibrated sprayer is exempt in both consumers (`machinery-system.ts:1195-1205`; `crop-operations.ts:833-846`); severity stays Medium.
- S60-02: Corrected - severity Medium -> Low (latent rename fragility only; drain fires for all current sprayer ids).
- S60-03: Confirmed - `machinery-system.ts:1214-1221`; `crop-operations.ts:830-847`.
- S60-04: Confirmed - shared canonical issue with PP4-03/PP4-04/RL-03.
- S60-05: Confirmed - `observe.ts:3140-3145`.
- NEW-01: New - over-apply double charge / overlap not consumed from inventory.
- Invalidated: 0.
