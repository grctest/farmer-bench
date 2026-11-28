# Findings and fixes — calibration-registry-gate farmer

Two open findings. The suspected "weaker path wins / one artifact skipped" seam is RESOLVED and removed.

## F-05-01 (MEDIUM) — Agreement verdict is not wired into publication

**Claim under audit:** Registry claims and band acceptance must agree on release status for a staged release.

**Live-caller chain / source:** `buildCalibrationRelease` (`calibration-report.ts:1065-1169`) produces the combined verdict, but its live callers are only `runCalibrationReport` (`:1172`) and the CLI entry (`:1237`). `RELEASE_COMMANDS` (`scripts/release.ts:94-119`) and `bun run check` (`package.json:15`) do not include `calibration:report`; V8 evidence is supplied opt-in (`evidence.ts:123-151`).

**Evidence:** [source-verified] caller chain + release/package scripts. [runtime-probed] canonical report is blocked yet release workflow has no calibration step.

**Agent impact:** A season can be published through the release workflow without either calibration path being consulted.

**Exact fix:** Add a release step or V8 evidence producer that consumes `buildCalibrationRelease().ok`, and expose the verdict in a read-only tool.

## F-05-02 (LOW) — Skip probe lacks a permanent regression test

**Claim under audit:** Prompt stage 6 requires proving that omitting one path input cannot let the other publish.

**Live-caller chain / source:** The structural guard is `ok = catalogGate.ok && ... && acceptanceGate.ok && evidence.rejected.length === 0` (`calibration-report.ts:1142-1150`), but no committed test exercises a missing-input root.

**Evidence:** [source-verified] guard expression; [runtime-probed] current both-blocked state only.

**Agent impact:** A future refactor could drop one conjunct without any test failing.

**Exact fix:** Add a test calling `buildCalibrationRelease([], rootWithoutClaims)` asserting `ok:false` and named blockers.


## Now-fixed items (removed from the open finding count)

- **F-05-R1 — Weaker path wins — RESOLVED:** `buildCalibrationRelease.ok` ANDs `catalogGate.ok`, `acceptanceGate.ok`, coverage/provisional checks and `evidence.rejected.length === 0` (`calibration-report.ts:1142-1150`); blockers from both paths are merged (`:1106-1141`). [runtime-probed] both paths blocked → combined `blocked`.
- **F-05-R2 — `buildCalibrationReport` consumed by a decision — RESOLVED:** `calibrationReleaseGate` (`calibration-registry.ts:226`) calls `buildCalibrationReport` and gates on `report.publishable`; live caller `buildCalibrationRelease:1081`.
