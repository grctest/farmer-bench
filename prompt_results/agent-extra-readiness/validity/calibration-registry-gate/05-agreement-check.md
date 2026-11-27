# Stage 5 — Agreement check

**Verdict: PARTIAL.** The two verdicts are combined by AND (so default disagreement blocks), but they are not cross-validated and one has an override.

**Doc intent.** Prompt: "compare the two verdicts; is a disagreement surfaced rather than ignored?"

**Source-verified.** `buildCalibrationRelease` (`scripts/calibration-report.ts:1142-1150`) computes `ok = catalogGate.ok && … && acceptanceGate.ok && evidence.rejected.length === 0` and `blockers` includes `catalogGate.blockers` (`:1115-1117`) and `acceptanceGate.blockers` (`:1141`). The JSON output exposes `gate`, `summary`, `acceptance`, `acceptanceGate` and `deviationReviews` (`:1186-1210`), so both verdicts are surfaced. There is **no** comparison between `report.status`/`claimBlockers` and `acceptanceGate.status`/`band blockers` beyond the AND; with `--accept-provisional`, `catalogGate.ok` becomes true even with blockers (F-05-01), so the AND no longer reflects registry disagreement.

**Runtime-probed.** `gateNoOverride:false` vs `gateWithOverride.ok:true` for the same blocked claim set — disagreement is not preserved once the override is applied.

**Agent impact.** Default behavior is safe; the override removes one side of the agreement check.

**Fix.** Do not let an override flip `ok`; expose a `verdictsAgree` boolean and require it for release.
