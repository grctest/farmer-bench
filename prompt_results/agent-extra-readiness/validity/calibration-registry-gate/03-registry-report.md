# Stage 3 — Registry report

**Verdict: FAIL.** The registry report produces a verdict, but the gate built from it can be overridden to publish even a fully blocked report.

**Doc intent.** Prompt: "trace building the calibration report from claims; is a release verdict produced?"

**Source-verified.** `buildCalibrationReport` (`src/farmbench/engine/calibration-registry.ts:174-219`) returns `{ summary, status, publishable, blockers, bySource, byConfidence, metadataGaps }`; `status` is `'blocked'` when blockers exist (`:204-213`). `calibrationReleaseGate` (`:225-252`) wraps it into an `ok`/`status`/`reason` result; its `acceptProvisional` branch (`:238-245`) returns `ok:true` even when `report.publishable === false`, retaining blockers but no longer enforcing them. `buildCalibrationRelease` supplies that flag from `--accept-provisional` (`scripts/calibration-report.ts:1081-1083`).

**Runtime-probed.** `registry.blockedReport {"publishable":false,"status":"blocked","blockers":["estimate-source","low-confidence","out-of-band"]}`; `registry.gateWithOverride {"ok":true,"status":"provisional-accepted"}` — the verdict exists, but the override neutralizes it.

**Agent impact.** The report is not the final authority; the gate can be flipped by a CLI flag while still displaying the blockers.

**Fix.** Limit the override to low-confidence/provisional blockers only (F-05-01).
