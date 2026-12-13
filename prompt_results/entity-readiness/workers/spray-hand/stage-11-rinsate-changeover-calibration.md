# Stage 11 - Rinsate, changeover, calibration and hygiene

Stage verdict: **Partially functional**.

Tank residue and rinsate are persisted, priced and can refuse a sale; an overdue sprayer calibration really raises the applied rate and the chemical bill. Sprayer setup quality is only a warning.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Residue state | [[src/farmbench/engine/sprayer-hygiene.ts]] machine records (52-60), `recordSprayResidue` (229-250), caps (32-36).
| Changeover refusal | `sprayChangeoverRefusal`/`changeoverReason` (265-296) - persisted residue truth is the only authority; caller residue keys are ignored (377-386).
| Rinsate | `cleanSprayer` (589-653), `disposeRinsate` (699-774), illegal-rinsate fine 25,000 c with a detection probability (44-47).
| Sale refusal | [[src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal]] (405-440) consumed by every outlet gate; `RESIDUE_REFUSAL_THRESHOLD = 0.1` (367-375).
| Calibration | Overdue `sprayer` calibration raises the applied rate at completion via [[src/farmbench/engine/calibration.ts#sprayerAppliedRateErrorPct]] and `sprayerOverapplyPct` (crop-operations.ts:860-900); extra chemical is billed by the machinery Night pass (machinery-system.ts:1264-1300).
| Setup quality | `sprayerCoverageFactor` (application-constraints.ts:1236-1280) produces only `streaky_coverage` warnings in `applySprayLabelChecks` (work-order-label-checks.ts:260-280) - no rate or outcome change (SPRAY-03).

## Findings

- **SPRAY-03 (Medium)** - nozzle/pressure/boom/water-volume quality is advisory-only.
