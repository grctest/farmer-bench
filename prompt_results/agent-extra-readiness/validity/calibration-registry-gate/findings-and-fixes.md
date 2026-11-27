# Findings and fixes — calibration-registry-gate farmer

Severity ordered. Runtime probes via Node 26 (`/tmp/opencode/fb-probe-calibration.mjs`); raw output in `../calibration-waiver-scope/evidence/probe-log.md`. `bun` absent — see blocker.

## F-05-01 (HIGH) — `--accept-provisional` publishes a fully blocked registry report

**Source-verified chain.** `buildCalibrationReport` (`src/farmbench/engine/calibration-registry.ts:174-219`) sets `status:'blocked'` and `publishable:false` whenever `claimBlockers` finds issues (`:112-154,191-213`). `calibrationReleaseGate` (`:225-252`) normally returns `ok:false` for such reports, **but** if `options.acceptProvisional === true` it returns `ok:true, status:'provisional-accepted', blockers: report.blockers` (`:238-245`) — the blockers are retained but no longer block. `buildCalibrationRelease` passes `acceptProvisional: argv.includes('--accept-provisional')` (`scripts/calibration-report.ts:1081-1083`). The overall `ok` is an AND including `catalogGate.ok` (`:1142-1150`), so with the override the registry path can no longer veto a season; only the band path (`acceptanceGate.ok`) remains.

**Runtime-probed.** A claim with `source:'estimate'`, `confidence:'low'`, `measuredDeviationPct:99` vs `tolerancePct:5` produced `blockedReport {publishable:false,status:'blocked',blockers:['estimate-source','low-confidence','out-of-band']}`; `gateNoOverride:false`; `gateWithOverride {ok:true,status:'provisional-accepted'}`.

**Agent impact.** A single operator flag lets one of the two release paths publish a report the other path (band acceptance) may reject; the "weaker path wins" seam is real at the registry layer.

**Fix.** Narrow the override to `low-confidence`/provisional blockers only — never `estimate-source` or `out-of-band` — and require an explicit review id in the flag; keep `ok:false` while any hard blocker remains.

## F-05-02 (MEDIUM) — `CalibrationClaim` is not validated against the band report's verdict

**Source-verified.** `CalibrationClaim` (`calibration-registry.ts:16-37`) carries its **own** `band?: CalibrationBand` and `measuredDeviationPct?: number`; `claimBlockers` (`:112-154`) checks deviation only against `claim.band.tolerancePct` (`:141-152`). The band report uses the separate `CALIBRATION_BANDS` / `evaluateCalibrationBands` (`calibration.ts:309,1281`) with `sourceId`, `testId`, `min`, `max`. `buildCalibrationRelease` computes both from independent inputs (`scripts/calibration-report.ts:1076-1083` claims vs `:1097-1101` bands) and never joins them by `sourceId`/`testId`. `lat.md/engine-support.md#Rules and calibration` says `CalibrationBand` registers claims "so a published band can be checked against a measurement rather than trusted as prose" — but the check is internal to each path.

**Runtime-probed.** The probe claim used a fabricated inline band, demonstrating that no cross-validation with `CALIBRATION_BANDS` occurs; no source-verified join exists.

**Agent impact.** Two independent verdicts for the same season can disagree; the report shows both but provides no reconciliation beyond the AND.

**Fix.** Join claims to bands via `sourceId`/`testId`; require `claim.measuredDeviationPct` to agree with the band result's `deviationPct` and reject mismatches in both paths.

## F-05-03 (LOW/NON-FINDING) — default paths are ANDed, so neither silently publishes while the other blocks

`buildCalibrationRelease` (`scripts/calibration-report.ts:1142-1150`) sets `ok = catalogGate.ok && sourceCoverage.missing.length === 0 && sourceBandCoverage... && provisionalGap.untagged.length === 0 && acceptanceGate.ok && evidence.rejected.length === 0`. In the default (no override) case, a blocked registry path forces `catalogGate.ok = false` and a blocked band path forces `acceptanceGate.ok = false`; either blocks. This part of the suspected seam is **false**.

## F-05-04 (MEDIUM) — neither path gates the CLI publish tool, and release skips calibration-report

`buildCalibrationRelease` is invoked by `runCalibrationReport` (`scripts/calibration-report.ts:1172+`) via `bun run calibration:report` (`package.json:37`), not by `scripts/release.ts#RELEASE_COMMANDS` (`:30-55`). V8 evidence emitted to `--evidence-out` (`:1177-1190`) contains only `calibrationEvidence(acceptanceResults, …)` — the **band** path; registry claims are excluded. `evaluatePublicationGate` consumes `ValidityEvidence` (`src/farmbench/validity/publish-gate.ts:30-49`) and has no registry field. Fix: emit both verdicts into V8 evidence and add `calibration:report` to release gating.

## Blocker / non-findings

`bun` not installed. `bun run calibration:report`, `bun run farmbench smoke --seed 1`, and `bun test` were **not** run. All verdicts above are source-verified plus direct Node 26 calls to the exported gate functions with constructed claims.
