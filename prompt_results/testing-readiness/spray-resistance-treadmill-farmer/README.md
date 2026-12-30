# Testing readiness: the spray-resistance treadmill farmer

Audit of `prompts/testing_prompts/11-spray-resistance-treadmill-farmer.md` re-derived from the current tree on 2026-12-28. Seed `1`, deterministic dispatcher probes plus source verification.

## Verdict

**Partially implemented — 2 high-severity blocking defects (F-01, F-02), plus 4 medium and 4 low findings.**

The repeated-use machinery exists and is reachable: same-mode resistance grows, `RESISTANCE_SAME_MODE_TRIP` and the 0.9 resistance gate work, changeover blocking and cleanout pricing work, rinsate legal/illegal pricing works, drift pre-checks and drift complaints work, REI/plant-back/label blocks work, and PPE/certification gates work. However, the **default zoned spray completion path bypasses almost all of the field-level consequences** (`REI`, plant-back stamps, drift complaints, sprayer residue/contamination, annual rate caps, `sprayApplications`), and it consumes **2 L for a 40-acre field** instead of 46 L. The treadmill is therefore much cheaper than designed for an ordinary agent that never opts out of zones (the default) and, separately, every fresh spray records a spurious `spray_plant_back` compliance violation.

## What was exercised (all runtime-probed unless stated)

- `projectResistanceTrajectory` / `resistanceFactorAfterSpray` / `fieldMoaResistance` / `sprayThresholdBlock` (pure + dispatcher).
- `changeoverReason`, `cleanSprayer`, `disposeRinsate`, `notifyPollinators`, `storageEfficacyFactor`, `recordContamination` (pure + `manage_sprayer`).
- `checkApplicationLabel` / `checkStandardSprayBlocks` / `applySprayLabelChecks` / `reiEntryOutcome` / `reiUntilTickFromHours`.
- `applySprayDriftComplaints`, `driftComplaintRisk`, `recordNeighbourComplaint`, `COMMUNITY_COMPLAINT_KINDS` (`crop_damage`).
- `buyPPE`, `ppeHazardFactor`, `certifiedRateMultiplier`, `heatInjuryFactor`, `safetyIncidentRate`.
- Fixed-seed dispatcher flow: scout → spray → PPE queue → purchase → activation → completion (zoned default and unzoned control).

## Report contents

- [verification.md](verification.md) — anchor resolution, tool surface, evidence classes, baseline test status.
- [resistance-and-changeover.md](resistance-and-changeover.md) — same-mode resistance, changeover/cleanout, storage, zoned-path resistance split.
- [rinsate-storage-pollinators.md](rinsate-storage-pollinators.md) — rinsate disposal, contamination, pollinator notice, storage shelf life.
- [drift-rei-labels.md](drift-rei-labels.md) — drift risk, complaints, REI/plant-back gates, label checks, spurious violations.
- [ppe-certification-safety.md](ppe-certification-safety.md) — PPE, certifications, injury rate, heat.
- [outcome-and-score.md](outcome-and-score.md) — measured efficacy, costs and the "spray forever" question.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings and exact fixes.

## Method and evidence classes

- Evidence classes used in this report: `source-verified` (file/symbol presence and code reading) and `runtime-probed` (executed against `createRun({ seed: '1' })` through `invokeTool`).
- Before any run, the emitted report states which class supports each claim. Claims marked `runtime-probed` were observed in this pass; hypothetical helper outputs (`projectResistanceTrajectory`, direct engine calls) are labelled `pure-probe`.
- The probe clock was set directly to day 4 or day 14 morning (seed `1`) so the drift pre-check would pass, and the field stand was synthesised with `createCropStand` (which requires a valuation).
- No live model provider was called.
- `prior/` and `probes/` contained no files in this tree and were left untouched.
