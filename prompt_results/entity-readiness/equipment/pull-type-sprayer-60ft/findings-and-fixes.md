# Findings and fixes - Pull-type sprayer (60 ft)

Severity-ranked; all locations from the current tree.

## S60-01 - Starting-fleet sprayer is calibration-overdue on day 0

- **Severity:** Medium
- **Location:** `src/farmbench/engine/scenario.ts` (590-618); `src/farmbench/engine/calibration.ts#calibrationOverdue` (304-332)
- **What the prompt claims:** A freshly available sprayer applies the labelled rate.
- **What the source does:** Starting machines have no `calibrationDays`; a missing stamp is "never calibrated", so the 15% over-apply and 7.5% overlap apply to the first spray.
- **Why it matters:** The opening sprayer silently over-applies and wastes chemical, costing cash and crop effect.
- **Exact fix:** Stamp starting-fleet calibration in `scenario.ts`, or treat a machine acquired this season as current.
- **Positive regression:** The first spray uses the labelled rate.
- **Negative regression:** After 180 days it over-applies by 15%.

## S60-02 - Boom drain at lay-up is keyed to an equipment-id substring

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (2450-2451, 2487, 2500-2502)
- **What the prompt claims:** Residual chemical/water is handled by a real drain or cleanout at lay-up.
- **What the source does:** Drain and `sprayerLayUp` fire only when `machine.equipmentId?.includes('sprayer')`. It works for `sprayer_pull_60ft` but is fragile: a sprayer with a different id, or a catalog rename, silently skips the drain.
- **Why it matters:** A boom could be stored with residue, and there is no capability-based check.
- **Exact fix:** Read the machine's catalog capability (`spray`) or kind (`sprayer`) from the equipment view instead of substring matching.
- **Positive regression:** A spray-capable machine with any id is drained at lay-up.
- **Negative regression:** A non-spray machine is not marked `sprayerLayUp`.

## S60-03 - RTK/overlap waste derived from kit presence, not a persisted lapse state

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1214-1221); `src/farmbench/engine/calibration.ts#overlapWastePct` (359-361)
- **What the prompt/caveat claims:** RTK-OVERLAP remains open: overlap waste is charged unconditionally.
- **What the source does:** Overlap is applied only inside the sprayer-overdue branch and only when the `guidance_rtk_kit` is not installed. I did not find unconditional charging, but the share is keyed to kit presence rather than a persisted RTK lapse, and the same overlap is not applied in the completion-path applied-rate calculation.
- **Why it matters:** Overlap cost and chemical consumption can disagree between the Night posting and the completion debit.
- **Exact fix:** Derive one persisted `rtkLapsed` flag and use it in both `applyCalibrationConsequences` and `applySprayWorkOrderCore`.
- **Positive regression:** With RTK current, overlap is 0 in both paths.
- **Negative regression:** With RTK lapsed, both paths charge 7.5%.

## S60-04 - Cold-season wear multiplier 4 and no 6-night cold cap

- **Severity:** Low (shared)
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (181); `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2534-2605)
- **What the prompt claims:** Cold wearFactor 2 vs 0.5; exposure 8%/night and 6 nights/year.
- **What the source does:** Multiplier is 4; the six-night ceiling is absent.
- **Why it matters:** Documentation drift and unbounded cumulative exposure.
- **Exact fix:** Align the constant/prompt; add a six-night stop.
- **Positive regression:** The 7th cold night changes nothing.
- **Negative regression:** Nights 1-6 lose at most 8%.

## S60-05 - Capacity/chemical buffer levels not in the primary observation

- **Severity:** Low
- **Location:** `src/farmbench/engine/observe.ts#buildObservation`
- **What the prompt claims:** The agent sees what it needs before committing.
- **What the source does:** Boom width and chemical/water tank levels are not surfaced in the primary observation; the agent must use inventory/status tools.
- **Why it matters:** Extra calls and a risk of a short-tank surprise.
- **Exact fix:** Add sprayer tank levels and boom width to the machinery observation slice.
- **Positive regression:** Observation reports remaining chemical litres.
- **Negative regression:** A full tank never reports negative remaining.
