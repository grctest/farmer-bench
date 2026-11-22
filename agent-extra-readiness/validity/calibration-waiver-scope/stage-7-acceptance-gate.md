# Stage 7 — Acceptance gate

**Contract (`lat.md/validity.md:25`):** `calibrationAcceptanceGate` "turns band dispositions into a publish decision"; `lat.md/validity.md:7–11` and `lat.md/scoring.md#Rankability and validity gates` put that decision behind V1–V9 publication.

**Live caller chain:**

1. `scripts/calibration-report.ts#buildCalibrationRelease` (1059) → `calibrationAcceptanceGate` (1095) → `calibration.ts#deviationReviewFor` (1321 → 1441).
2. Same function → `calibrationEvidence` (1096) → `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (192) → `scripts/validity-gates.ts:237–246` → `src/farmbench/validity/gates.ts#evaluateValidityGates` (182) → `evaluateCalibration` (433–459).
3. The V8 pass rule (`gates.ts:441–455`) is `!withinBand && waived !== true` → fail; `waived === true` → pass, with evidence text `(N waived by explicit accept review)`.

**What works:** `calibrationAcceptanceGate` (`calibration.ts:1295–1342`) blocks missing observations and unit mismatches (1302–1307), requires a scoped accept for every `documented` deviation (1316–1324), returns a closed status set `pass|documented|blocked` (301–306), and propagates blockers into the report (`calibration-report.ts:1122`). The `--seed 1` report shows `acceptanceGate.ok: true, status: "documented", blockers: []` with four accepted deviations.

**What is broken:**

- The gate inherits the Stage 4 hole: because `deviationReviewFor` ignores `sourceVersion`/`sourceId`, `calibrationAcceptanceGate` cannot fail closed on a wrong-edition waiver. `evidence/v8-gate-probe.json` shows `V8pass: true` for both the baseline and the wrong-sourceVersion case.
- `calibrationEvidence` deliberately does not merge `withinBand` (physics truth) and `waived` (governance overlay) — `calibration.ts:1469–1475` — but `evaluateCalibration`'s evidence text (`gates.ts:450–455`) still claims "88 calibration metrics are inside their published bands" when only 84 are, with four waived. The report overstates physics compliance.
- The report's aggregate `status` is `blocked` (497 catalog/source blockers) while `acceptanceGate.ok` is `true`. There is no requirement that a waiver be re-validated when the overall release is blocked for unrelated reasons; a later re-run with the coverage gaps closed would publish the same waiver set without re-checking scope.

**Fix:** add the sourceVersion/sourceId checks in `deviationReviewFor`; change `evaluateCalibration`'s evidence string to separate "inside band" from "waived deviations" counts; make `buildCalibrationRelease` re-run `calibrationAcceptanceGate` with the final `asOf` immediately before `ok` is computed, and add a release assertion that no `waived` metric has a rejected scope.
