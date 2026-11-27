# Findings and fixes — calibration registry vs band release agreement

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe setup and raw observations are in [README.md](README.md).

---

## F1 — Critical: V8 publishes on band-only evidence while the registry path blocks; the verdicts are never reconciled

**File/symbol:** `scripts/calibration-report.ts#runCalibrationReport:1171-1189` writes only `release.evidence` (band metrics from `calibrationEvidence`) into `--evidence-out`; `src/farmbench/validity/evidence.ts#parseCalibrationEvidence:192` parses only a metrics array; `src/farmbench/validity/gates.ts#evaluateValidityGates:226-228` / `#evaluateCalibration:437-459` decide V8 from those metrics alone. `scripts/calibration-report.ts#CombinedCalibrationRelease:1039-1056` has `report` and `acceptanceGate` as sibling fields with no agreement field.

**Live-caller chain:** `scripts/calibration-report.ts#runCalibrationReport:1170` → `#buildCalibrationRelease:1074-1095` (registry `report` at 1074, band `acceptanceGate` at 1095, band `evidence` at 1096) → `runCalibrationReport:1176-1189` (`v8.metrics = release.evidence.metrics`) → `validity/evidence.ts#parseCalibrationEvidence:192` → `scripts/validity-gates.ts#runCollection:237-246` → `validity/gates.ts#evaluateValidityGates:226-228` → V8.

**`--seed 1` probe:** `.calib-probe.ts` — registry `{claimCount:310, status:'blocked', publishable:false, blockerCount:497}`; band `{ok:true, status:'documented', pass:84, documented:4}`; combined `{ok:false, status:'blocked', blockerCount:497}`; V8 from the emitted band-only evidence `{id:'V8', pass:true, evidence:'88 calibration metrics are inside their published bands (4 waived by explicit accept review)'}`.

**Impact:** the weaker path wins at the publication gate — a season the registry rejects is published by V8. `lat.md/validity.md#Calibration and performance:25` promises a publish decision from band dispositions, but `lat.md/design-decisions.md#Evidence over claims:37-41` is violated because the registry evidence is never supplied.

**Fix:** add `agreement:{ok,registryStatus,bandStatus,reason}` to `CombinedCalibrationRelease` and `--evidence-out`; extend `parseCalibrationEvidence` to require it; make `evaluateCalibration` fail V8 when `agreement.ok !== true`; add a test that blocked-registry + passing-bands fails V8.

---

## F2 — Critical: `--accept-provisional` publishes a report that remains blocked in the same artifact

**File/symbol:** `src/farmbench/engine/calibration-registry.ts#calibrationReleaseGate:238-245` (blanket `acceptProvisional` override) and `scripts/calibration-report.ts#buildCalibrationRelease:1075-1077,1145-1150` (flag from argv; `status` copied from `catalogGate.status`).

**Live-caller chain:** `package.json` script `calibration:report` / `bun scripts/calibration-report.ts` → `#runCalibrationReport:1166` → `#buildCalibrationRelease:1075` → `calibrationReleaseGate(claims,{acceptProvisional: argv.includes('--accept-provisional')})` → `#runCalibrationReport:1224-1229` (exit code). Tests codify the behavior at `tests/unit/scripts/calibration-report.test.ts:54,89`.

**`--seed 1` probe:** default run → exit 1, `status:'blocked'`, 497 blockers. `--accept-provisional` → **exit 0**, `status:'provisional-accepted'`, top-level `gate.blockerCount:0`, reason `'operator accepted a provisional calibration report; 4 documented out-of-band deviation(s)'`, while the embedded `report` is `{status:'blocked', publishable:false, blockers:497}`. Direct probe: `calibrationReleaseGate(claims,{acceptProvisional:true}).ok:true` with 497 blockers; `buildCalibrationRelease(['--report-only','--accept-provisional']).ok:true` with an embedded blocked report.

**Impact:** a bare CLI flag waives `low-confidence`, `missing-source`, `estimate-source` and `out-of-band` blockers with no owner, scope, observed range or expiry — unlike the scoped `CALIBRATION_DEVIATION_REVIEWS` mechanism (`validity/calibration.ts#deviationReviewFor:1441`). The emitted artifact contradicts itself, so a downstream consumer reading `report` sees blocked while one reading `gate` sees published.

**Fix:** remove the override or require a scoped, expiring review record per blocked claim (reject it for `missing-id`/`missing-source`/`estimate-source`); keep all 497 blockers in the top-level payload; set `ok` only when `report.publishable === true` and `agreement.ok === true`.

---

## F3 — High: both gate helpers pass vacuously when their artifact is omitted

**File/symbol:** `src/farmbench/engine/calibration-registry.ts#buildCalibrationReport:204-209,213` and `#calibrationReleaseGate:229-237`; `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate:1300-1342`.

**Live-caller chain:** `#calibrationReleaseGate:229` → `buildCalibrationReport:204-218`; `scripts/calibration-report.ts#buildCalibrationRelease:1074-1075` → registry gate, and `:1091-1095` → band gate; test callers at `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:312-313` and `tests/unit/validity/calibration.test.ts:60`.

**`--seed 1` probe (skip probe):** `buildCalibrationReport([])` → `{status:'verified', publishable:true}`; `calibrationReleaseGate([])` → `{ok:true, reason:'all calibration values meet the confidence gate'}`; `calibrationAcceptanceGate([])` → `{ok:true, status:'pass', reason:'all calibration observations are inside their bands'}`. Contrast `evaluateCalibrationBands(CALIBRATION_BANDS,[])` → `calibrationAcceptanceGate(...)` → `{ok:false, blockerCount:88}`.

**Impact:** the exact suspected seam — one path's artifact can be skipped while the other publishes — is live in the published helper functions. Only the ad-hoc AND in `buildCalibrationRelease` protects the combined path, and V8 (F1) does not use it.

**Fix:** return `no-claims` / `no-results` / `missing-bands` blockers on empty or partial inputs, checked against `REQUIRED_SOURCE_CONSTANT_IDS` and `CALIBRATION_BANDS`; add regression tests for all four empty-artifact probes.

---

## F4 — High: `CalibrationClaim` is never checked against the band verdict

**File/symbol:** `src/farmbench/engine/calibration-registry.ts#CalibrationClaim:16-37`, `#claimBlockers:112-154` (the only `out-of-band` check is claim-local at 141-152), `#buildCalibrationReport:174-219`. No import of `src/farmbench/validity/calibration.ts` exists in the registry module.

**Live-caller chain:** `scripts/calibration-report.ts#buildCalibrationRelease:1070-1075` → `#collectCalibrationClaims:166` + `#collectSourceRegisterClaims:248` → `buildCalibrationReport:1074` → `calibrationReleaseGate:1075`; the band verdict is computed separately at `:1091-1095` and only ANDed at `:1136-1144`. No edge connects a claim to a band id or acceptance result.

**`--seed 1` probe:** 497 registry blockers (308 low-confidence claims) coexist with `acceptanceGate.ok:true` and 84/88 bands passing. `CalibrationClaim.testId`/`band`/`measuredDeviationPct` are optional and 309/310 claims are `incomplete`, so most claims have no band fidelity at all.

**Impact:** "registry claims and band acceptance agree" cannot be evaluated per value — the registry's notion of a band is optional claim metadata, not `CALIBRATION_BANDS` and `calibrationEvidence`. Agreement is only a whole-report AND, which V8 and the release workflow bypass.

**Fix:** add `bandId` to `CalibrationClaim`, bind it to a `CALIBRATION_BANDS` entry in `collectCalibrationClaims`/`collectSourceRegisterClaims`, and emit a `band-rejected` blocker in `claimBlockers` using `deviationReviewFor`; add `agreement` to `CalibrationReport` and require it in `buildCalibrationRelease`.

---

## F5 — High: neither gate is reachable from the agent's public tool surface or the release workflow

**File/symbol:** `scripts/release.ts#RELEASE_COMMANDS:28-41` / `#runReleaseWorkflow:44-82` / `#writeReleaseJson:100-131`; `src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`.

**Live-caller chain:** `package.json:scripts.release` → `runReleaseWorkflow` → nine commands, none a calibration step; `src/farmbench/tools/registry/observe.ts#get_observation:251,260` → `buildObservation:667`; `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema:253` / `#fallbackArgKeysFor:240` → `tools/registry.ts:238-243,297-298,338-342` (schema plumbing is live but exposes no release tool).

**`--seed 1` dispatcher probe:** `createRun({seed:'1'})` → `createSession` → `invokeTool('get_observation')` succeeded (`observationEnvelopeOk:true`) with 403 registered tools; `registryHasCalibrationReleaseTool:false`; observation keys contain no `calibration`/`registry`/`release` field. `farmbench --help` has no calibration or publish command; `bun scripts/calibration-report.ts` is the only surface.

**Impact:** an agent playing the season cannot see either verdict, cannot request a release through tools, and cannot be blocked by tooling — the gates are operator-only scripts, contradicting the audit's "exposed, reachable and functional" requirement.

**Fix:** add `get_calibration_release` to a tool registry group plus its arg keys to `input-schema-fallbacks.ts`; add a bounded `calibrationRelease` view to `Observation`; add a `farmbench calibration report` CLI command and a `calibration` step to `RELEASE_COMMANDS` gating `writeReleaseJson`.

---

## F6 — Medium: the claim inventory is static catalog metadata, not derived from the `--seed 1` season

**File/symbol:** `scripts/calibration-report.ts#collectCalibrationClaims:166-245`, `#collectSourceRegisterClaims:248-263`, `#buildDefaultCalibrationObservations:297-1037`.

**Live-caller chain:** `#buildCalibrationRelease:1070-1073` → collectors; `:1091-1094` → `buildDefaultCalibrationObservations(root)`. None receives `FarmRun`, `FarmState`, seed or catalog hash.

**`--seed 1` probe:** season produced `steps:1460`, `finalHash:718082a3…`, `navCents:21175513`; the calibration report produced the same 310 claims / 88 bands regardless of that run. Observations are cached in `OBSERVATION_CACHE` (calibration-report.ts:108) and the code comments them as "model outputs, not external verification" (292-295).

**Impact:** there is no season-specific evidence that the two paths agree; the registry verdict is a catalog-metadata audit, so a release decision cannot be attributed to the year an agent played.

**Fix:** thread `seed`, `catalogHash` and terminal `stateHash` into `CalibrationClaim` and `CalibrationReport`; add at least one run-derived claim; add a test that a different seed/catalog hash changes the report digest.

---

## F7 — Low: machine-calibration helpers named by the docs are intentionally unwired

**File/symbol:** `src/farmbench/engine/calibration.ts` header `// @intentional-unwired: calibration helpers are used by report/test consumers only, never a live tick.`; `#calibrationAdjustmentCents:7` and `#calibrationDue:66` have no live callers outside `src/farmbench/public/engine-core.ts:5-7` and `src/farmbench/public/engine.ts:335-348` barrel exports. `#calibrationFuelUpliftPct:258` is consumed by `src/farmbench/engine/machinery-system.ts` (and `UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT` at calibration.ts:264), so the fuel penalty path is live.

**`--seed 1` probe:** `grep` of live callers (mirrored tree verified against live files) found zero call sites for the two helpers; `calibrate_equipment` exists as a tool but does not consume `calibrationAdjustmentCents`.

**Impact:** `lat.md/engine-support.md#Rules and calibration:41` says `calibrationAdjustmentCents` "prices calibration errors" and `calibrationDue`/`calibrationOverdue` "track the interval"; only `calibrationOverdue` is live. The doc overstates implemented behavior for this lens.

**Fix:** call `calibrationAdjustmentCents` from the machinery cost settlement that currently applies an inline factor and call `calibrationDue` from `get_machine_status`/`calibrate_equipment`, or remove the unused helpers from the public barrel and update `lat.md/engine-support.md#Rules and calibration` to match.
