# Stage 7 — Release attempt

**Verdict: PARTIAL.** `buildCalibrationRelease` is the release artifact builder and does consider both paths, but it is a dry-run CLI step outside `RELEASE_COMMANDS` and outside the `publish` tool.

**Doc intent.** Prompt: "run `scripts/calibration-report.ts#buildCalibrationRelease` under the conflict; does the artifact fail closed, or does the weaker path win?"

**Source-verified.** `buildCalibrationRelease` (`scripts/calibration-report.ts:1065-1169`) returns `{ ok, status, reason, blockers, report, sourceCoverage, sourceBandCoverage, acceptance, acceptanceResults, acceptanceGate, deviationReviews, evidence }`. `runCalibrationReport` (`:1172+`) prints JSON and returns an exit code (nonzero when blocked). `scripts/release.ts#RELEASE_COMMANDS` (`:30-55`) does **not** include `calibration:report`; `evaluatePublicationGate` (`publish-gate.ts:26-65`) has no registry field. Under no override, conflicting verdicts fail closed via the AND (`:1142-1150`); under `--accept-provisional`, the registry side is neutralized (stage 6).

**Runtime-probed.** Gate functions probed directly; `buildCalibrationRelease` itself was not run (it reads the repository root; bun absent).

**Agent impact.** No agent-facing release action exists, and the operator release workflow skips this report entirely.

**Fix.** Add `calibration:report` to `RELEASE_COMMANDS` and emit both verdicts into V8 evidence.
