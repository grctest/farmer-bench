# Stage 6 — Skip probe

**Verdict: FAIL.** The `--accept-provisional` flag skips registry blockers, allowing one path to publish while the other path alone decides.

**Doc intent.** Prompt: "omit the artifact one path consumes and see whether the other path still publishes."

**Source-verified scenario.** Supply a claim with `source:'estimate'` and `confidence:'low'` (the registry path's artifacts missing/invalid); without override, `buildCalibrationReport` yields `publishable:false/status:'blocked'` and `calibrationReleaseGate` returns `ok:false`. With `--accept-provisional`, `buildCalibrationRelease` forwards the flag (`scripts/calibration-report.ts:1081-1083`) and `calibrationReleaseGate` returns `ok:true, status:'provisional-accepted'` (`calibration-registry.ts:238-245`). The band path may still block overall via `acceptanceGate.ok`, but the registry artifact has been skipped — the weaker path has won locally.

**Runtime-probed.** `registry.gateNoOverride false`; `registry.gateWithOverride {"ok":true,"status":"provisional-accepted"}` for the identical blocked claim. This is a direct Node 26 probe of the real gate function; no repository file changed.

**Agent impact.** An operator flag can silently waive hard registry blockers (including `out-of-band`) without a review, defeating agreement.

**Fix.** F-05-01: reject override for `estimate-source` and `out-of-band` blockers; require a named accept review.
