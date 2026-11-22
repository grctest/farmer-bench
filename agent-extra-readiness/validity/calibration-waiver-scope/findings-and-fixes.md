# Findings and fixes — calibration waiver scope

Severity-ranked. Every finding cites either a live-caller chain (file/symbol + line) or a `--seed 1` probe result in [`evidence/`](evidence/). Fixes are file/symbol-level.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| F-01 | **Critical** | `deviationReviewFor` never checks `sourceVersion` or `sourceId`; wrong-edition reviews keep out-of-band bands green and V8 passes. |
| F-02 | **High** | Release path pins `asOf` to a 2026 constant, so review expiry can never fire on release. |
| F-03 | **High** | The fail-closed band gate is not wired into `check`/`release-check`; V8 calibration evidence is optional. |
| F-04 | Medium | Agent cannot see bands, ranges or review rules through tools or `buildObservation`. |
| F-05 | Medium | No tool to attach/waive a review; waiver has no state mutation or settlement effect. |
| F-06 | Medium | No test covers deviation-review scope (`deviationReviewFor`, `sourceVersion`, review constants). |
| F-07 | Medium | Doc-named evidence helper `calibrateCatalogRevenue` has no live caller (baselined as unused). |
| F-08 | Low | `scripts/calibration-report.ts:1102` uses a second, scope-blind `.find()` lookup for blocker text. |
| F-09 | Low | V8 evidence text says out-of-band metrics are "inside their published bands"; review precedence unspecified. |

---

## F-01 — Critical: sourceVersion/sourceId scope is dead metadata

- **Live-caller chain:** `scripts/calibration-report.ts#buildCalibrationRelease` (1059) → `calibrationAcceptanceGate` (1095) → `src/farmbench/validity/calibration.ts#deviationReviewFor` (1321 → 1441) and → `calibrationEvidence` (1096 → 1476 → 1493/1515/1522) → `src/farmbench/validity/gates.ts#evaluateValidityGates` (182) → `evaluateCalibration` (433–455).
- **Code:** `CalibrationDeviationReview.sourceVersion` is declared at `calibration.ts:1361` with the comment "Source packet/version the sign-off applies to (scope binding)"; `sourceId` at 1355. `deviationReviewFor` (1446–1466) checks only `bandId` (1448), `observedMin`/`observedMax` (1449–1460) and `expiresOn` (1461–1463). A whole-tree search finds `sourceVersion` only at `calibration.ts:1361, 1376, 1389, 1402, 1417` — declaration and four literals. Neither `CalibrationBand` (243–256) nor `CalibrationBandResult` (274–288) has a sourceVersion field, and the four source records (`source-register.ts:160, 236, …`) have no `edition`.
- **Probe (`evidence/waiver-probe2.json`):** with all four real reviews present and only `corn-gdd-to-maturity`'s `sourceVersion` changed to `packet-v99`, `reviewDecision: "accept"`, `gateOk: true`, `targetBlocked: false`, `waivedForTarget: true`. Control `wrong-range` → `reviewDecision: null`, `gateOk: false`, `targetBlocked: true`. `evidence/v8-gate-probe.json`: wrong-sourceVersion → `V8pass: true` with the same evidence string as baseline; wrong-range → `V8pass: false`.
- **Impact:** a review signed for a different packet/edition (or a different source) changes a publication decision. The narrow lens — "deviation reviews cannot keep a band green past their scope" — fails.
- **Fix:** change `deviationReviewFor` (calibration.ts:1441) to accept the band/result source (`sourceId`, and a bound expected `sourceVersion`); require `review.sourceId === result.sourceId` and `review.sourceVersion === expectedVersion` with fail-closed behavior when either is missing; update callers at `calibrationAcceptanceGate:1321` and `calibrationEvidence:1493,1515,1522`; add `edition: 'packet-v1'` to the four source records in `src/farmbench/catalog/source-register.ts`; add unit tests for wrong sourceVersion/sourceId.

## F-02 — High: expiry cannot fire on the release path

- **Live-caller chain:** `scripts/calibration-report.ts#buildCalibrationRelease` (1059) → `calibrationAcceptanceGate(acceptanceResults)` (1095) and `calibrationEvidence(acceptanceResults, CALIBRATION_DEVIATION_REVIEWS)` (1096), both omitting the `asOf` parameter → `calibration.ts#deviationReviewFor` (1441) default `asOf = CALIBRATION_REVIEW_AS_OF` (1432, `'2026-11-14'`) → expiry comparison at 1461–1463.
- **Probe (`evidence/waiver-probe.json`):** `expired (asOf 2028-01-01) real reviews` → `reviewFound: null`, `gateOk: false`, all four bands blocked. `evidence/waiver-probe2.json`: review with `expiresOn: '2020-01-01'` under the default asOf → blocked. The comparison works *when invoked with a date*.
- **Impact:** shipped reviews expire `2027-12-31` (`calibration.ts:1379,1392,1405,1420`), but release always evaluates them as of `2026-11-14`; after the real expiry date `calibration:report` will still accept them and V8 will still pass. `lat.md/validity.md:25`'s "expire" guarantee is not live on release.
- **Fix:** add `--as-of` to `runCalibrationReport` (scripts/calibration-report.ts:1166) and an `asOf` argument to `buildCalibrationRelease` (1059); pass it explicitly at 1095 and 1096; default to the release artifact date (`release-manifest.json#generatedAt`) instead of a source constant; add a fail-closed test for expired reviews.

## F-03 — High: band gate is not a release gate

- **Live-caller chain:** `evaluateCalibrationBands` has one caller, `scripts/calibration-report.ts:1091`, inside `buildCalibrationRelease`; `runCalibrationReport` is reached only via `scripts/calibration-report.ts#runCalibrationReport` (1166) and the `calibration:report` package script. It is absent from `package.json`'s `check` chain and from `scripts/release-check.ts#REQUIRED_SCRIPTS` (18–29). `runReleaseCheck` (61–66) only checks that required scripts exist in `package.json`. `scripts/validity-gates.ts:237–246` parses calibration evidence only when `--calibration-evidence` is supplied.
- **Probe (`evidence/calibration-report.txt`):** `bun scripts/calibration-report.ts` exits 1 with `status: "blocked"` and 497 blockers, while `acceptanceGate.ok: true`. No automatic `check` path consumes this.
- **Impact:** a wrong-sourceVersion waiver (F-01) is never seen by CI or the publication gate unless an operator manually runs the report and passes the artifact. The "fail-closed calibration release report" (`calibration-report.ts:1057`) is opt-in.
- **Fix:** add `bun run calibration:report -- --report-only` to the `check` script; add `calibration:report` to `REQUIRED_SCRIPTS`; make `validity:gates` require `--calibration-evidence` in CI and fail closed when the artifact is missing or stale.

## F-04 — Medium: agent has no orientation into calibration state

- **Probe (`evidence/dispatcher-probe-seed1.json`):** `createRun({seed:'1'}) → createSession → invokeTool('get_observation')` succeeds; of 403 registered tools, zero are calibration-band/deviation-review/waiver tools (matches are `get_corn_mrtn_n_rate_band`, `calibrate_equipment`, `get_forecast_calibration`, `record_construction_review`, `husbandry_task`); `buildObservation` returns 33 keys, none calibration/validity-related. `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (live callers at `src/farmbench/tools/registry.ts:238–243, 297–298, 338–342`) expose no band arguments.
- **Impact:** the agent cannot see band ranges, review scope or waiver status; stage 1 of the operational loop is documentation-only.
- **Fix:** add `get_calibration_bands`/`get_deviation_reviews` to `src/farmbench/tools/registry/observe.ts#observeToolEntries` and a `calibration` view to `buildObservation`; add their argument keys to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` if no handwritten schema is provided.

## F-05 — Medium: no attach tool; waiver has no settlement effect

- **Live-caller chain:** reviews are only consumed in-process by `calibrationAcceptanceGate`/`calibrationEvidence` (`calibration.ts:1295, 1476`) from the static `CALIBRATION_DEVIATION_REVIEWS` constant (1372–1428). No tool in `src/farmbench/tools/**` references `deviationReviewFor`, `CALIBRATION_DEVIATION_REVIEWS` or `sourceVersion`; no farm-state seam stores a review (`lat.md/state-seams.md` has no calibration seam).
- **Probe (`evidence/dispatcher-probe-seed1.json`):** no scoped tool among 403; `evidence/season-scripted-seed1.json` shows the `--seed 1` season settles crops and livestock (crop sale 439,926¢, livestock sale 496,332¢, 1460 ticks) but emits no calibration artifact.
- **Impact:** the persona cannot perform "attach an expired/wrong-range/wrong-sourceVersion review" through the public tool surface; the waiver changes only a report/V8 bit, never observable farm state or a tool result. Advisory, not settled.
- **Fix:** add a gated `attach_deviation_review` tool that validates scope through `deviationReviewFor`, stamps provenance (`sourceVersion`, `asOf`, reviewer), and records the decision in the run archive/observation; expose the resulting disposition in `buildObservation`.

## F-06 — Medium: scope rules are untested

- **Evidence:** `grep -rn -E "deviationReviewFor|sourceVersion|CALIBRATION_DEVIATION_REVIEWS" tests/` returns no matches in the workspace; `lat.md/testing.md#Test specifications` requires every test group to have a spec, and `lat.md/validity#Calibration and performance` claims fail-closed scoped waivers.
- **Impact:** F-01/F-02 regressions would not be caught by `bun test`.
- **Fix:** add `tests/unit/calibration-deviation-scope.test.ts` (plus its `lat.md/tests/unit-validity.md` spec/backlink) asserting: correct review accepts; wrong band, wrong range, expired, `reject`, missing review, wrong `sourceVersion` and wrong `sourceId` all block.

## F-07 — Medium: doc-named calibration evidence helper has no caller

- **Live-caller chain:** `lat.md/validity.md:23` says `calibrateCatalogRevenue` supplies calibration evidence. Its only reference outside `calibration.ts:92` is `scripts/unused-exports-baseline.json:228` (accepted-unused ratchet; `scripts/check-unused-exports.ts:73–78`). `bandSource` (`calibration.ts:1529`, baseline 227) and `summarizeCalibration` (baseline 229) are equally uncalled.
- **Impact:** published helpers in the design doc are dead; catalog-level plausibility evidence never reaches the release report.
- **Fix:** call `calibrateCatalogRevenue` and `summarizeCalibration` from `scripts/calibration-report.ts#buildCalibrationRelease` and include `bandSource` provenance in the artifact; remove their entries from `unused-exports-baseline.json`; update `lat.md/validity.md` if the intended design is to drop them.

## F-08 — Low: duplicate, scope-blind lookup in the report

- **Live-caller chain:** `scripts/calibration-report.ts:1102` uses `CALIBRATION_DEVIATION_REVIEWS.find(candidate => candidate.bandId === bandId)` to decorate blocker text, bypassing `calibration.ts#deviationReviewFor` (1441) used by the actual gate at 1095 and evidence at 1096.
- **Impact:** a second source of truth for "which review covers this band"; will mislabel waivers if the review set or scope rules change.
- **Fix:** replace with `deviationReviewFor(result, reviews, asOf)` using the same `result` and `asOf` as the gate.

## F-09 — Low: misleading V8 evidence text and undefined review precedence

- **Live-caller chain:** `calibrationEvidence` (`calibration.ts:1476`) keeps `withinBand: false` for waived bands; `src/farmbench/validity/gates.ts#evaluateCalibration` (433–455) then emits `"88 calibration metrics are inside their published bands (4 waived by explicit accept review)"`.
- **Probe (`evidence/v8-gate-probe.json`):** baseline and wrong-sourceVersion both produce that exact string although four metrics have `withinBand: false`.
- **Impact:** readers of the publication evidence overstate physics compliance; the governance overlay is indistinguishable from an inside-band result in the evidence text.
- **Fix:** rewrite `gates.ts:450–455` to report `inside=84, waived=4, outside=0`; additionally define deterministic precedence in `deviationReviewFor` (any in-scope `reject` wins over `accept`) since the current first-match rule at 1447 is undocumented.
