# Findings and fixes — calibration waiver scope (re-audit)

Lens: **a deviation review cannot keep a band green past its scope** (band,
source, source version, observed range, expiry). The audit checks whether
`#CALIBRATION_DEVIATION_REVIEWS` / `#deviationReviewFor` /
`#calibrationAcceptanceGate` / the V8 gate are live, observable and correct end
to end, and whether a fixed-seed season can produce evidence for any of it.

**Method (operator constraint).** This is a deliberate re-run to verify fixes.
No tests, benchmarks, season simulations, CI checks or fixed-seed `--seed 1`
dispatcher probes were run; runtime behavior was **not** re-probed. Every result
below is a fresh static trace of file/symbol pairs and their live-caller chains
against the current source, which the prompt's section 6 accepts in place of a
`--seed 1` probe. Where a behaviour would need execution to confirm, the text
says "static trace" and never claims an observed run result. Line numbers are
from the audited checkout. The prior report in this folder was used only as a
historical lead; each finding was re-derived from current source.

## Severity definitions

| Severity | Meaning in this report |
| --- | --- |
| Critical | A documented guarantee is silently violated on the default path, or a wrong decision can publish. |
| High | A documented guarantee is enforced only outside its claimed boundary (no live consumer, no recomputation, dead helper), so the default path cannot exercise it. |
| Medium | Bounded correctness/robustness gap, stale scope, or an agent-facing surface that is missing or ambiguous. |
| Low | Consistency, validation or documentation debt with no decision-changing effect today. |

## Summary

| Id | Severity | Title | Status |
| --- | --- | --- | --- |
| F1 | High | V8 trusts a caller-supplied `waived` boolean; review scope is never recomputed at the gate | Persists |
| F2 | High | The only run-derived band evaluator (`runCalibrationSweep`) has no production caller; V8 observations are static reads | Persists |
| F3 | Medium | Calibration bands and review rules are absent from the agent tool surface | Persists |
| F4 | Medium | Expiry is judged against wall-clock; the deterministic `CALIBRATION_REVIEW_AS_OF` baseline is test-only | Persists |
| F5 | Medium | `sourceVersion` scope is checked against a module constant, not the band's source record | Persists |
| F6 | Medium | Three of five reviews cannot match the current observation source (stale review scope) | Persists |
| F7 | Low | `expiresOn` is compared as an unvalidated string | Persists |
| F8 | Low | Acceptance-gate blocker semantics disagree with V8's open-blocker semantics | Persists |
| F9 | Low | V8 `blockers` evidence is published but never consulted in `allowed` | Persists |
| F10 | Medium | The release workflow can never reach the V8 consumption step while the three acceptance blockers are open | Persists |
| F11 | Low | `normalizeEvidenceBase` drops `v8.blockers` from `--base` evidence | Persists |

Counts: **Critical 0, High 2, Medium 5, Low 4.**

## Resolved since prior audit

None. Every one of the eleven prior findings (F1–F11) was re-derived from the
current source and persists unchanged; no fix, verifier, tool or validator was
added. Concretely, the re-run confirmed the absence of all of the following in
the current tree:

- `verifyCalibration` in `src/farmbench/validity/gates.ts#ValidityVerifiers`
  (lines 131–162) and in
  `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (lines 137–155) → F1 persists.
- any production call to
  `src/farmbench/validity/calibration.ts#runCalibrationSweep` (its only caller is
  `tests/unit/zz-todo-v3-contracts.test.ts:328`) → F2 persists.
- `get_calibration_status` or any tool projecting `CALIBRATION_BANDS` /
  `#CALIBRATION_DEVIATION_REVIEWS` (`grep ... *.ts` → no matches) → F3 persists.
- any caller of `CALIBRATION_REVIEW_AS_OF` outside
  `tests/unit/validity/calibration.test.ts` → F4 persists.
- `assertCalibrationReviewRegistry` (no matches) and any use of
  `SourceRecord.edition` in the waiver path → F5 persists.
- changed review ranges or observation scalings in
  `scripts/calibration-report.ts#buildDefaultCalibrationObservations`
  (lines 705–755) and `src/farmbench/validity/calibration.ts#deviationReviewFor`
  registry (1515–1586) → F6 persists.
- ISO-date validation of `expiresOn` in `#deviationReviewFor`
  (lines 1625–1627 still a raw string compare) → F7 persists.
- a shared blocker predicate between `#calibrationBlockerReconciliation`
  (1634–1652) and `#evaluateCalibration` (1023–1032) → F8 persists.
- `calibrationBlockers` in the `allowed` expression of
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (lines
  98–102) → F9 persists.
- an `--report-only` split of the `calibration-report` step in
  `scripts/release.ts#RELEASE_COMMANDS` (lines 129–139) → F10 persists.
- carrying `v8.blockers` through
  `scripts/validity-gates.ts#normalizeEvidenceBase` (lines 502–504) → F11
  persists.

Note: a new file `src/farmbench/validity/baselines.ts` (re-exported from
`src/farmbench/public/ops-validity.ts:13–16`) does call `runLifecycleDriver`, but
it validates committed baseline gates and never touches `CALIBRATION_BANDS`,
`runCalibrationSweep` or waiver scope. It is not a fix for any finding.

---

## F1 (High) — V8 trusts `waived`; review scope is not recomputed at the gate

**Lens:** stages 6/7 — an expired, out-of-range or wrong-sourceVersion review
should not keep a band green. The producer checks scope; the consumer does not.

**Evidence**

- `src/farmbench/validity/gates.ts#evaluateCalibration` (gates.ts:1008–1069)
  passes an out-of-band metric on `metric.waived !== true` alone (line 1036).
  It never calls `#deviationReviewFor`, never sees `expiresOn`, `observedMin`,
  `observedMax` or `sourceVersion`. Its input type `#CalibrationMetricEvidence`
  (lines 208–214) carries only `id`, `withinBand`, `waived`.
- `src/farmbench/validity/evidence.ts#parseCalibrationEvidence`
  (evidence.ts:561–603) copies `waived: true` straight out of the JSON
  (line 591) and discards every other review field, so the gate has nothing to
  validate even if it wanted to.
- `src/farmbench/validity/gates.ts#ValidityVerifiers` (lines 131–162) and
  `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (lines 137–155) supply verifiers for V1, V3, V6, V7, V9, V11 and V13 — there is
  no calibration verifier, unlike the verifiers that make V1/V3/V9/V13 recompute
  their evidence.
- `#evaluateValidityGates` V8 dispatch (gates.ts:554–559) calls
  `evaluateCalibration(evidence.v8.metrics)` with no verifier.

**Live-caller chain**

`scripts/validity-gates.ts#runValidityGatesCollection` (parse at
validity-gates.ts:611–624, assembly at 666–678, report at 684)
→ `src/farmbench/validity/gates.ts#validityReleaseReport`
→ `src/farmbench/validity/gates.ts#evaluateValidityGates` (V8 dispatch,
gates.ts:554–559)
→ `src/farmbench/validity/gates.ts#evaluateCalibration`.

**What the docs promise:** `lat.md/validity.md` (line 11) says "an out-of-band
calibration metric passes only with `waived: true`", and (line 25) "Fail-closed
deviation waivers are scoped and expire through `#CALIBRATION_DEVIATION_REVIEWS`
and `#deviationReviewFor`." The scope promise is true of the producer, not of
the gate that acts on the evidence.

**Impact.** If `dist/calibration-evidence.json` is stale, hand-edited, or was
produced by a different review registry, V8 accepts the waiver. For any
non-blocker band, `{withinBand:false, waived:true}` is enough to turn V8 green,
regardless of expiry or observed range. (The three `#CALIBRATION_ACCEPTANCE_BLOCKERS`
bands are still blocked by id, see F8.)

**Fix.** Add `verifyCalibration` to `#ValidityVerifiers` in
`src/farmbench/validity/gates.ts` and fail V8 closed when it is absent on the
release path, mirroring V1/V3. Implement it in `production-verifiers.ts` by
re-running `#deviationReviewFor` for each documented metric using the artifact
date, the `#CALIBRATION_BANDS` row and the observed value. Alternatively carry
`decision`, `sourceVersion`, `observedMin/Max` and `expiresOn` in the V8 evidence
and validate them inside `#evaluateCalibration`.

---

## F2 (High) — `runCalibrationSweep` has no production caller

**Lens:** stage 2/8 — "from a `--seed 1` run, are all calibration bands actually
evaluated against observed values?"

**Evidence**

- `src/farmbench/validity/calibration.ts#runCalibrationSweep`
  (calibration.ts:160–203) is the only band evaluator that runs lifecycle
  drivers over seeds. Its only caller outside its own module is
  `tests/unit/zz-todo-v3-contracts.test.ts` (import line 94, call line 328). A
  fresh grep over `src/` and `scripts/` returns only its definition in
  production code.
- The release producer `scripts/calibration-report.ts#buildCalibrationRelease`
  (calibration-report.ts:1306–1309) instead calls
  `#evaluateCalibrationBands(CALIBRATION_BANDS,
  buildDefaultCalibrationObservations(root))`. That observation builder
  (calibration-report.ts:454+) reads catalog JSON, pure engine functions and
  `scripts/data/calibration-evidence.json`; it never creates or advances a run.
- `lat.md/validity.md` (line 23) also describes `runCalibrationSweep` as
  checking "modeled revenue against `REVENUE_GUARDRAIL`", but the implementation
  compares driver terminal/opening NAV ratios through `driverWithinBand`
  (calibration.ts:183–187) and never reads `REVENUE_GUARDRAIL` (used only at
  calibration.ts:105, 752, 764 by other functions).

**Live-caller chain**

`scripts/release.ts#RELEASE_COMMANDS` (release.ts:129–139)
→ `scripts/calibration-report.ts#runCalibrationReport`
→ `scripts/calibration-report.ts#buildCalibrationRelease`
→ `src/farmbench/validity/calibration.ts#evaluateCalibrationBands`
→ `src/farmbench/validity/calibration.ts#evaluateCalibrationBand`.

The run-derived branch `runCalibrationSweep` → `runLifecycleDriver` +
`driverWithinBand` stops at the test file. Driver bands do reach the nightly
gate through `src/farmbench/validity/nightly-harness.ts` (line 326), but those are
`DRIVER_BANDS`, not the `#CALIBRATION_BANDS` that reviews waive.

**Impact.** A 365-day season can pass or fail without moving a single
calibration band, and a band regression in a real run would not reach V8.

**Fix.** Call `#runCalibrationSweep` (or a one-seed, 365-day variant) from
`#buildCalibrationRelease`, merge its metrics by id into the V8 evidence and the
acceptance gate, and correct the `REVENUE_GUARDRAIL` sentence in
`lat.md/validity.md`. If the sweep is intentionally retired, delete it and fix
the doc instead of publishing a dead helper.

---

## F3 (Medium) — calibration bands and review rules are not on the agent surface

**Lens:** stage 1 — does the agent see the bands, their ranges and the review
rules?

**Evidence**

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` contains no tool that projects
  `#CALIBRATION_BANDS`, `#CALIBRATION_DEVIATION_REVIEWS` or the acceptance gate;
  grep for `get_calibration_status` / `calibration_status` over all `*.ts`
  returned no matches.
- The only calibration-named agent tool is
  `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
  registering `get_forecast_calibration` (info-economy.ts:1364–1366), which
  scores submitted forecasts (MAE/RMSE/bias/Brier/coverage).
  `src/farmbench/engine/observe.ts#buildObservation` points the forecast slice
  at it (`enablingTool: 'get_forecast_calibration'`, observe.ts:694); nothing in
  the observation mentions validity calibration. `get_corn_mrtn_n_rate_band` is
  an agronomic nitrogen band; machinery/sensor tools use machine calibration.
- `src/farmbench/public/ops-validity.ts` exposes only
  `#CALIBRATION_ACCEPTANCE_BLOCKERS` (ops-validity.ts:19) and blocker helpers
  from the calibration module; the bands and reviews are not public API. The
  only surface that prints `#CALIBRATION_DEVIATION_REVIEWS` is the operator
  script (`scripts/calibration-report.ts:1433`).
- `src/farmbench/tools/input-schema-fallbacks.json` has arg keys for
  `get_forecast_calibration` but none for a calibration-status tool.

**Impact.** An AI agent cannot discover the bands, their ranges, which
deviations are waived, or when a waiver expires. Three unrelated concepts share
the word "calibration" (machine, forecast, validity), so even a diligent agent
reading tool descriptions is misdirected.

**Fix.** Add a read-only `get_calibration_status` tool (phase `*`) that projects
`#CALIBRATION_BANDS` with the latest band results, the matching review (decision,
range, expiry), the acceptance gate and the blocker registry, and register its
argument keys in `src/farmbench/tools/input-schema-fallbacks.ts`/`.json`. If
calibration is deliberately operator-only, say that explicitly in
`lat.md/validity.md` and in the tool docs so the absence is intentional rather
than undiscovered.

---

## F4 (Medium) — expiry uses wall-clock; the deterministic baseline is test-only

**Lens:** stage 5 — does an expired review stop keeping a band green?

**Evidence**

- `src/farmbench/validity/calibration.ts#calibrationReviewAsOf`
  (calibration.ts:1404–1407) returns the current UTC date. It is the default
  `asOf` for `#calibrationAcceptanceGate` (line 1419) and `#calibrationEvidence`
  (line 1664).
- `scripts/calibration-report.ts#buildCalibrationRelease` calls both without a
  date (calibration-report.ts:1310–1314), so the release decision depends on the
  day it is run.
- The deterministic baseline `CALIBRATION_REVIEW_AS_OF = '2026-11-14'`
  (calibration.ts:1594) is referenced only by
  `tests/unit/validity/calibration.test.ts` (lines 14, 76, 108, 213).

**Impact.** The same committed inputs can flip between pass and blocked on a
later date with no code or data change, and the published deterministic review
baseline has no live caller.

**Fix.** Thread an explicit `asOf` from the script (artifact date, run clock, or
`CALIBRATION_REVIEW_AS_OF` as the documented fallback) into both
`#calibrationAcceptanceGate` and `#calibrationEvidence`, and record it in the
emitted V8 evidence.

---

## F5 (Medium) — `sourceVersion` is checked against a module constant

**Lens:** stage 4 — does the lookup check the review's sourceVersion against the
band?

**Evidence**

- `src/farmbench/validity/calibration.ts#deviationReviewFor`
  (calibration.ts:1613–1615) rejects a review unless
  `review.sourceVersion === CALIBRATION_REVIEW_SOURCE_VERSION` (`'packet-v1'`,
  calibration.ts:1596).
- `#CalibrationBand` (calibration.ts:244–257) carries no source version at all;
  the version lives on the source register
  (`src/farmbench/catalog/source-register.ts#SourceRecord`, which has optional
  `edition`, source-register.ts:35–36). Nothing checks that a review's `bandId`
  and `sourceId` even belong together, and no validator runs over the review
  registry (contrast `#assertCalibrationBlockerRegistry`, calibration.ts:334–375;
  `assertCalibrationReviewRegistry` has no matches).

**Impact.** "Wrong-sourceVersion" is only wrong relative to one global literal.
A review stamped `packet-v1` passes for a band whose source edition changed, and
a review with a typo'd `bandId` is silently dead rather than rejected.

**Fix.** Add `#assertCalibrationReviewRegistry(reviews, bands)` that requires a
known `bandId`, a `sourceId` equal to that band's, an ISO `expiresOn`, a
`decision` and owner/rationale, and a `sourceVersion` equal to the band's source
record edition. Call it from `#buildCalibrationRelease` beside
`#assertCalibrationBands`.

---

## F6 (Medium) — three of five reviews cannot match the current observations

**Lens:** stage 3/4 — review scope against the evidence actually produced.

**Evidence**

- Observations: `scripts/calibration-report.ts:742–747` uses
  `fullSeasonMidpointCdays` 1425 scaled by 1.8 = 2565 C-days
  (`scripts/data/calibration-evidence.json`), `:750–755` uses soybean
  `midpointCdays` 1305 × 1.8 = 2349, and `:705–710` uses the operator
  `triggerWfps` 0.8.
- Reviews: `corn-gdd-to-maturity` accepts only 1400–1450
  (calibration.ts:1517–1529), `soybean-gdd-to-maturity` only 1190–1210
  (1530–1542), and `soil-denitrification-onset` only 0.59–0.61 (1543–1557).
- Under those values the first three bands are inside their published bands
  anyway (e.g. corn 2450–2700 with 15% tolerance), so the reviews are never
  consulted; if the operator file were removed the observations would be the
  catalog values the reviews were written for.

**Impact.** The waiver registry describes an older observation source. A review
that can never match is indistinguishable from no review, and nothing reports
it. The two live reviews (`soybean-planting-loss-late` at 0.007 vs
0.0068–0.0072, `soil-ph-optimum` at 5.8 vs 5.7–5.9) are the only ones exercised.

**Fix.** Add a reconciliation like `#calibrationBlockerReconciliation` that
lists reviews whose band never produces an observed value inside their range,
and derive review ranges from the same observation ids the report emits.

---

## F7 (Low) — `expiresOn` is an unvalidated string comparison

**Evidence.** `src/farmbench/validity/calibration.ts#deviationReviewFor`
compares `review.expiresOn < asOf` as raw strings (calibration.ts:1625). No
function validates `#CALIBRATION_DEVIATION_REVIEWS` entries, unlike
`#assertCalibrationBlockerRegistry`.

**Impact.** An ISO-format typo usually fails closed, but a non-date string such
as `'soon'` sorts above any `2026-*` date and reads as unexpired.

**Fix.** Validate ISO dates in the registry assertion from F5 and compare
parsed day ordinals instead of strings.

---

## F8 (Low) — blocker semantics disagree between the acceptance gate and V8

**Evidence.** `src/farmbench/validity/calibration.ts#calibrationBlockerReconciliation`
(calibration.ts:1634–1652) treats a band as "observed" only when
`!result.withinBand`, so a blocker whose band is now in band is reported
`stale`. `src/farmbench/validity/gates.ts#evaluateCalibration`
(gates.ts:1023–1032) blocks any metric whose id is in the registry regardless of
`withinBand` or `waived`. The two layers cannot agree on the same state.

**Impact.** The acceptance report can say a blocker is stale/clear while V8
still fails on it. The stricter direction is safe, but the reason text is
misleading.

**Fix.** Extract one `blockerOpen(bandId, result)` predicate shared by both, or
document in `lat.md/validity.md` that V8 is the stricter authority and the
reconciliation's `stale` is advisory.

---

## F9 (Low) — V8 `blockers` are published but not consulted in `allowed`

**Evidence.** `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
surfaces `calibrationBlockers` (publish-gate.ts:117, 140–143) without using them
in the `allowed` decision (lines 98–102); `lat.md/validity-evidence.md` (line 100)
states this. The actual enforcement is V8's metric-id check.

**Impact.** Two mechanisms can disagree: the publication result can carry open
blockers while `allowed` is true (when V8 passed some other way).

**Fix.** Either consult the blockers in `allowed`, or keep them advisory and
name that in the gate reason so the field cannot be mistaken for an
enforcement.

---

## F10 (Medium) — the V8 consumption step is unreachable in a green release

**Evidence.** `scripts/release.ts#RELEASE_COMMANDS` (release.ts:118–191) runs
`calibration-report --evidence-out dist/calibration-evidence.json` (129–139)
before `validity:gates --collect ... --calibration-evidence` (140–157), and
`#runReleaseWorkflow` stops on the first nonzero exit (release.ts:291–298).
`scripts/calibration-report.ts#runCalibrationReport` exits 1 when `!release.ok`
(calibration-report.ts:1442–1446), and `ok` is false while the three
`#CALIBRATION_ACCEPTANCE_BLOCKERS` are registered (`calibration.ts:312–331`;
`release.ok` requires `acceptanceGate.ok` and `evidence.rejected.length === 0`,
calibration-report.ts:1351–1359; V8 blocks those ids at gates.ts:1023–1032).
`lat.md/validity.md` documents the three deliberately red bands.

**Impact.** The release workflow always stops before V8 consumes the waiver
artifact, so the end-to-end waiver path has no green execution to observe; it
is exercised only by unit tests and ad-hoc script runs.

**Fix.** Split the calibration step into an evidence-only step
(`--report-only --evidence-out ...`; the flag already exists at
calibration-report.ts:1442) followed by the V8 gate, or let the release workflow
continue past the known-red acceptance section while V8 records the blockers;
alternatively close the three blockers with operator data. Either way the V8
path should be reachable in a workflow run.

---

## F11 (Low) — `normalizeEvidenceBase` drops `v8.blockers`

**Evidence.** `scripts/validity-gates.ts#normalizeEvidenceBase` maps a supplied
`v8` section to `{ calibration: sections.v8.metrics }` (validity-gates.ts:502–504),
discarding `sections.v8.blockers`. The `--calibration-evidence` path keeps them
through `#parseCalibrationEvidence` (evidence.ts:594–602).

**Impact.** The same evidence file behaves differently depending on whether it
arrives via `--base` or `--calibration-evidence`; blockers silently vanish.

**Fix.** Carry `blockers` through `EvidenceInput` (or an `extra` field) so both
paths produce the same V8 section.
