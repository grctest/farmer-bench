# Stage 2 — Claim inventory

**Verdict: PASS.** Claims are collected from live sources on each report build.

**Doc intent.** Prompt: "from a `--seed 1` run, are registry calibration claims actually collected?"

**Source-verified.** `buildCalibrationRelease` (`scripts/calibration-report.ts:1076-1079`) builds `claims = [...collectCalibrationClaims(root), ...collectSourceRegisterClaims()]` and passes them to `buildCalibrationReport`. `summarizeCalibrationClaims` (`src/farmbench/engine/calibration-registry.ts:157-171`) counts total/low/medium/high/incomplete. `CalibrationClaim` (`:16-37`) requires `id`, `source`, `confidence` with optional metadata (`edition`, `url`, `applicableRange`, `testId`, `band`, `measuredDeviationPct`, `reviewer`).

**Runtime-probed.** A claim with `source:'estimate'`, `confidence:'low'` was correctly summarized as blocked (`estimate-source`, `low-confidence`, `out-of-band`). No seed-1 season was run (bun absent), so the inventory is source-verified, not observed at runtime.

**Agent impact.** Collection is live; the defect is in verification and override, not inventory.

**Fix.** Join claims to band results (F-05-02).
