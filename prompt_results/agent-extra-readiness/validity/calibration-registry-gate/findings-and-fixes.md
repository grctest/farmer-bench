# Findings and fixes

Severity-ranked findings for the calibration-registry-gate lens. Each finding cites a
`file#symbol` pair and its live-caller chain (or the grep showing its only callers are
tests/its own CLI). No tests or simulations were run; line numbers are locators.

Summary: **0 Critical, 3 High, 5 Medium, 10 Low.**

---

## High

### H-1 · High · V8 trusts `waived` from the artifact instead of re-checking the scoped review

**Evidence.** `scripts/calibration-report.ts#runCalibrationReport` writes
`v8.metrics` from `validity/calibration.ts#calibrationEvidence`, which sets
`waived: review?.decision === 'accept'` using `#deviationReviewFor` scoped by band,
source, source version, observed range and `expiresOn` (calibration.ts:1678-1690,
1604-1631). The consumer `validity/evidence.ts#parseCalibrationEvidence` keeps only
`id`, `withinBand` and an optional `waived: true` (lines 572-598), and
`validity/gates.ts#evaluateCalibration` passes any out-of-band metric with
`waived === true` (lines 1033-1041). It never calls `deviationReviewFor`.

**Live-caller chain.**

```
scripts/calibration-report.ts#runCalibrationReport → #buildCalibrationRelease
  → validity/calibration.ts#calibrationEvidence → deviationReviewFor (wall-clock asOf)
  → --evidence-out
scripts/validity-gates.ts#runCollection → validity/evidence.ts#parseCalibrationEvidence
  → validity/gates.ts#evaluateValidityGates → #evaluateCalibration
```

**Impact.** A `dist/calibration-evidence.json` generated while a waiver was valid keeps
passing V8 after the waiver expires (all five reviews expire 2027-12-31). The artifact
records no `asOf`, generation time, code hash or catalog hash, so staleness is
undetectable. A recomputed `calibrationAcceptanceGate` would block, so the two release
paths disagree and the V8 path wins. The same hole accepts a hand-edited
`withinBand: true`.

**Fix.**
- Extend `CalibrationMetricEvidence` (gates.ts:208-214) with the review inputs:
  `sourceId`, `observed`, `asOf`, `decision` and `expiresOn`.
- In `evaluateCalibration`, call `deviationReviewFor(metric, CALIBRATION_DEVIATION_REVIEWS, asOf)`
  and require `decision === 'accept'`; do not accept a bare `waived` boolean.
- In `parseCalibrationEvidence`, reject an artifact whose declared `acceptanceGate.ok`
  is false, and reject a `waived` metric without the review fields.
- Stamp the artifact with `generatedAt`, `asOf`, `engineBuildHash` and the catalog hash,
  and reject a mismatch in `runCollection`.

### H-2 · High · Registry claims are never validated against the band verdict

**Evidence.** `engine/calibration-registry.ts#CalibrationClaim` carries `band?: CalibrationBand`
using the **engine** `CalibrationBand` (`{min,max,unit?,basis?,tolerancePct?}`, line 7),
while the acceptance path uses a different `CalibrationBand` with required
`id/sourceId/domain/unit/tolerancePct/testId/confidence/basis`
(`validity/calibration.ts:244-257`). `scripts/calibration-report.ts#collectCalibrationClaims`
can populate the claim's band and deviation from catalog provenance (lines 356-379),
but `catalog/schemas.ts#ProvenanceSchema` is `{source, confidence}` with
`additionalProperties: false` (lines 17-23), and a static search of
`src/farmbench/catalog/data` finds zero occurrences of `band`,
`measuredDeviationPct`, `testId`, `reviewer`, `edition`, `url` or `applicableRange`.
`#collectSourceRegisterClaims` (line 396) never sets a band or deviation either.
`#claimBlockers`' out-of-band branch (engine/calibration-registry.ts:142-153) therefore
never fires.

**Live-caller chain.**

```
scripts/calibration-report.ts#runCalibrationReport → #buildCalibrationRelease
  → #collectCalibrationClaims(root)  // catalog provenance, no band fields (schema-forbidden)
  → #collectSourceRegisterClaims()   // no band fields
  → engine/calibration-registry.ts#calibrationReleaseGate → #buildCalibrationReport → #claimBlockers
```

The band verdict never enters `calibrationReleaseGate`; the two results are only
conjoined in `buildCalibrationRelease` (scripts/calibration-report.ts:1351-1359).

**Impact.** The lens's central guarantee — registry claims and band acceptance agree
on release status — is not implemented. A claim can be "verified" while its source
band is failing, and the registry report cannot see it. The same-name types make a
future join silently wrong: `claimBlockers` compares
`Math.abs(measuredDeviationPct) > band.tolerancePct` (a percent of the value), while
`evaluateCalibrationBand` computes `tolerance = (max-min)*tolerancePct/100` and a
deviation relative to `band.min/max` (validity/calibration.ts:1336-1343).

**Fix.**
- Define one band type in a shared module and have both paths import it (or convert
  explicitly in `buildCalibrationRelease`).
- Join claims to `CALIBRATION_BANDS` by `sourceId` and evaluate each claim against the
  same `CalibrationBandResult` (`evaluateCalibrationBand`) instead of a private
  tolerance formula.
- Pass the band results into `calibrationReleaseGate` (new argument) and block a
  claim whose band id is `documented`/`missing-observation`/`incompatible-units`
  without an accepted review.
- Add a test: a failing band must make `calibrationReleaseGate` fail even when every
  claim is high-confidence.

### H-3 · High · The release workflow is dead-ended at the calibration step

**Evidence.** `scripts/release.ts#RELEASE_COMMANDS` runs
`bun run calibration:report -- --evidence-out dist/calibration-evidence.json`
without `--report-only` (lines 129-139). `scripts/calibration-report.ts#runCalibrationReport`
returns 1 unless `release.ok` (lines 1442-1446), and `buildCalibrationRelease.ok` is
false in the current tree: `calibrationAcceptanceGate` blocks on
`market-analyst-accuracy`, `market-analyst-bias` and `waterlogging-onset`
(tests/unit/validity/calibration.test.ts:68-137), and `calibrationReleaseGate` blocks
on low-confidence claims (tests/unit/engine/land-auctions-rent-renegotiation.test.ts:321-335).
The committed test asserts `runCalibrationReport([]) === 1` and
`runCalibrationReport(['--accept-provisional']) === 1`
(tests/unit/scripts/calibration-report.test.ts:104-110).

**Live-caller chain.**

```
package.json "release" → scripts/release.ts#runReleaseWorkflow
  → RELEASE_COMMANDS['calibration-report']
  → package.json "calibration:report" → runCalibrationReport
  → buildCalibrationRelease → calibrationReleaseGate + calibrationAcceptanceGate
  → exit 1 → runReleaseWorkflow breaks the loop (lines 291-298)
```

**Impact.** In the current tree the workflow never reaches `validity-gates`,
`validity-publish`, `nightly-gate`, `reference-check`, `golden`, `cli-help` or
`smoke`. The end-to-end release loop cannot be exercised, so the V8 artifact and the
publication gate are untested in the real sequence. The three red bands are
deliberate, but the operational consequence (a permanently unreachable release path)
is not documented in `lat.md/validity.md`.

**Fix.**
- Split evidence export from the gate: run `calibration:report --report-only --evidence-out`
  as the artifact-producing step, then let V8/`evaluatePublicationGate` decide
  (V8 already fails on the three blockers).
- Or add a structured "known blockers" mode to `buildCalibrationRelease`: exit 0 only
  when every blocker is a member of the documented `CALIBRATION_ACCEPTANCE_BLOCKERS`
  set (and still exit 1 for any other blocker), recording the known-blocked state in
  the artifact.
- Do not simply delete the step; that would leave V8 without evidence.

---

## Medium

### M-1 · Medium · The evidence artifact omits the registry verdict and `v8.blockers`; `acceptanceGate` is written but ignored

**Evidence.** `scripts/calibration-report.ts#runCalibrationReport` writes
`{ v8: { metrics, documented, accepted, rejected, acceptanceGate } }`
(lines 1394-1400). It writes no `catalogGate`/registry verdict and no `blockers`.
`validity/evidence.ts#parseCalibrationEvidence` reads only `metrics` and optional
`blockers` (lines 572-598) and ignores `acceptanceGate`.
`validity/publish-gate.ts#evaluatePublicationGate` surfaces `v8.blockers` as
`calibrationBlockers` (lines 117, 140-143), but no release-path producer writes them,
so the field is always absent.

**Live-caller chain.**

```
runCalibrationReport → --evidence-out (producer)
validity-gates.ts#runCollection → parseCalibrationEvidence → ValidityEvidence.v8.blockers
  → publish-gate.ts#evaluatePublicationGate → PublicationGateResult.calibrationBlockers (advisory)
```

**Impact.** A reviewer cannot tell from the artifact which release path blocked or
whether the registry gate ran. The documented machine-readable blocker registry is
dead from the producer side; the `acceptanceGate` snapshot in the file is not checked
against the metrics it accompanies.

**Fix.**
- In `runCalibrationReport`, write `v8.blockers` from
  `acceptanceGate.blockerReconciliation`/`blockerRegistry` and a `registryGate`
  section with `{ ok, status, blockers }`.
- In `parseCalibrationEvidence`, validate `blockers` and fail closed when
  `acceptanceGate.ok` disagrees with the verdict recomputed from `metrics`.
- Add `schemaVersion` and `generatedAt` to the artifact.

### M-2 · Medium · `--report-only` suppresses the registry gate's exit code while still writing the evidence artifact

**Evidence.** `scripts/calibration-report.ts#runCalibrationReport` writes the
`--evidence-out` file first (lines 1387-1407) and returns 0 for `--report-only`
regardless of `release.ok` (lines 1442-1446). No live caller passes `--report-only`
(`package.json:40` and `scripts/release.ts:129-139` do not; only tests do).

**Live-caller chain.** `runCalibrationReport(['--report-only','--evidence-out',path])`
→ writes metrics → returns 0. Then `validity-gates.ts#runCollection --calibration-evidence path`
consumes them.

**Impact.** One flag turns the registry gate into a no-op while still feeding V8. If a
future CI or operator uses `--report-only` to "just get the artifact", the registry
path is skipped and nothing in the artifact says so.

**Fix.** Reject `--report-only` together with `--evidence-out` (throw), or stamp
`reportOnly: true` in the artifact and have `parseCalibrationEvidence` reject it.
Keep `--report-only` for console inspection only.

### M-3 · Medium · `calibrate_equipment` does not charge owner hours for the default `W-owner` path

**Evidence.** `tools/registry/machinery-logistics.ts#calibrateToolEntry`: only a
named, non-owner worker is updated through `updateWorkerDay` and accrues pay
(lines 217-262). With the default `W-owner`, `labourPayCents` stays 0 and
`state.extendedSystems.wellbeing.workedHoursToday` is never increased, even though
`CALIBRATION_WORKER_HOURS[kind]` is 0.5-2 hours and the description says worker-hours
are consumed. Compare `tools/registry/perennial-blocks.ts#perennialCapacityGate` and
`#chargePerennialHours`, which charge `PERENNIAL_OWNER_HOURS` against
`engine/scheduler/capacity.ts#ownerHoursForState`.

**Live-caller chain.**

```
runner/dispatcher.ts#invokeTool → #invokeToolCore → tools/registry.ts#findTool
  → machineryToolEntries → calibrateToolEntry
  → (W-owner) no wellbeing/labour write
```

**Impact.** A full-year agent can calibrate every machine in one day at zero cost,
eliminating every overdue-calibration penalty (fuel uplift, planter seed error,
sprayer over-application, combine loss). That undermines the economic purpose of the
calibration loop.

**Fix.** In the `W-owner` branch, read `wellbeing.workedHoursToday`, return
`OWNER_HOURS_EXCEEDED` (with `enablingTool: 'end_day'`) when
`workedHoursToday + CALIBRATION_WORKER_HOURS[kind] > OWNER_OPERATOR_BANDS.maxHoursPerDay`,
and add the hours to `workedHoursToday` on success, reusing the perennial helper or
`ownerHoursForState`.

### M-4 · Medium · Claim metadata extraction is dead under the catalog schema, and `metadataGaps` cannot change a decision

**Evidence.** `scripts/calibration-report.ts#collectCalibrationClaims` reads
`edition`, `url`, `applicableRange`, `testId`, `reviewer` (and `band`/deviation) from
provenance (lines 337-383), but `catalog/schemas.ts#ProvenanceSchema` only permits
`source` and `confidence` (lines 17-23, `additionalProperties: false`). Zero catalog
data occurrences were found for each field. `engine/calibration-registry.ts#buildCalibrationReport`
computes `metadataGaps` (lines 185-203) and `#summarizeCalibrationClaims` computes
`incomplete` (line 169), but `#calibrationReleaseGate` never reads them.

**Live-caller chain.**

```
runCalibrationReport → buildCalibrationRelease → collectCalibrationClaims
  → buildCalibrationReport → metadataGaps (printed by runCalibrationReport:1421, never gated)
```

**Impact.** The report appears to check metadata completeness but the check cannot
fail a release, and under the real catalog the five gap counters are simply the claim
count. Agents and reviewers can misread it as a quality gate.

**Fix.** Either extend `ProvenanceSchema` with optional `edition`/`url`/`testId`/
`reviewer` fields (keeping `additionalProperties: false`) or delete the dead reads.
If metadata is meant to gate, turn `metadataGaps` into blockers in
`buildCalibrationReport`; otherwise label it advisory in the output and docs.

### M-5 · Medium · The release verdict depends on the host wall clock, not the season clock or a recorded date

**Evidence.** `validity/calibration.ts#calibrationReviewAsOf` returns
`new Date().toISOString().slice(0, 10)` (lines 1405-1407) and is the default `asOf` for
`#deviationReviewFor` (1607), `#calibrationAcceptanceGate` (1419) and
`#calibrationEvidence` (1664). `scripts/calibration-report.ts#buildCalibrationRelease`
calls them with no explicit date (lines 1306-1314). The reviews expire 2027-12-31
(calibration.ts:1522-1576).

**Live-caller chain.**

```
runCalibrationReport → buildCalibrationRelease
  → calibrationAcceptanceGate(results)            // asOf = today
  → calibrationEvidence(results, reviews)         // asOf = today
  → --evidence-out (no asOf recorded)
```

**Impact.** The same tree, same data and same seed produce different release verdicts on different dates. After 2027-12-31 every accepted deviation becomes unreviewed and the release flips to blocked with no code change; conversely a previously generated artifact still passes V8 (H-1). This is non-reproducible benchmark behaviour.

**Fix.** Thread one explicit `asOf` through `buildCalibrationRelease` (from
`CALIBRATION_REVIEW_AS_OF` or an artifact/season date), record it in
`CalibrationAcceptanceGate` and in the `--evidence-out` artifact, and have V8 reject an
artifact whose `asOf` is outside the accepted window.

---

## Low

### L-1 · Low · `calibrationAdjustmentCents` has no production caller

**Evidence.** `engine/calibration.ts#calibrationAdjustmentCents` (line 9) is called
only from `tests/unit/engine/equipment-market-storage-calibration.test.ts:33`. The
module header documents it as report/test-only; it is exported through the public
engine facet.

**Fix.** Remove it, or wire it into the report that needs it; if kept, mark it
`@intentional-unwired` with an authority-map entry so the no-caller state is explicit.

### L-2 · Low · V8's evidence text for registered blockers contradicts the committed test

**Evidence.** `validity/gates.ts#evaluateCalibration` puts registered blockers in the
`blocked` list (`open acceptance blockers: …`) and excludes them from `failed`
(lines 1023-1055). `tests/unit/scripts/calibration-report.test.ts:99-101` expects the
V8 evidence to contain `outside calibration bands: waterlogging-onset`.

**Fix.** Choose one vocabulary: include both lists in the evidence string, or update
the test to the `open acceptance blockers` wording. Keep the `pass` verdict unchanged.

### L-3 · Low · A missing provenance source becomes `'unknown'` instead of a blocker

**Evidence.** `scripts/calibration-report.ts#collectCalibrationClaims` line 333:
`const source = optionalString(sourceRecord, 'source') ?? 'unknown';`.
`engine/calibration-registry.ts#claimBlockers` only rejects an empty source (line 122)
or `'estimate'` (line 128); `#calibrationClaimComplete` counts `'unknown'` as complete
(line 103).

**Fix.** Keep the missing value empty (or a sentinel the blocker function rejects) so
`missing-source` fires; use a display-only `'unknown'` in the report if needed.

### L-4 · Low · `calibrationReleaseGate` reports a medium-confidence report as fully passing, and the status vocabulary conflates confidence with acceptance

**Evidence.** `engine/calibration-registry.ts#buildCalibrationReport` sets
`status: 'provisional'` for medium confidence with no blockers and
`publishable: true` (lines 205-214). `#calibrationReleaseGate` then returns
`ok: true` with the reason "all calibration values meet the confidence gate"
(lines 231-237). `--accept-provisional` only matters when `publishable` is false
(low confidence), producing `'provisional-accepted'`.

**Fix.** Either require explicit acceptance for `'provisional'` too, or rename the
statuses so `provisional` (medium confidence) and `provisional-accepted` (operator
accepted low confidence) are unambiguous; make the `ok` reason name the status.

### L-5 · Low · `buildCalibrationRelease` throws instead of returning a blocked report

**Evidence.** `scripts/calibration-report.ts#buildCalibrationRelease` calls
`assertProvisionalCoverage` and `assertCalibrationBands` before building the report
(lines 1264-1270). `runCalibrationReport` has no try/catch, so a coverage/band
registry error escapes as an uncaught exception rather than the structured report the
rest of the function returns.

**Fix.** Catch the asserts and return a `CombinedCalibrationRelease` with `ok: false`
and a synthetic blocker, or validate the registry in a separate step with a typed
message and exit code.

### L-6 · Low · The combined release `status` describes only the registry gate

**Evidence.** `scripts/calibration-report.ts#buildCalibrationRelease` line 1362:
`status: ok ? catalogGate.status : 'blocked'`. A band-only failure and a registry-only
failure both surface as `blocked`; a passing band gate with an accepted registry gate
surfaces as `provisional-accepted`.

**Fix.** Publish both statuses plus an agreement field, e.g.
`{ registry: catalogGate.status, acceptance: acceptanceGate.status, agreement: 'both-pass' | 'registry-blocked' | 'band-blocked' | 'both-blocked' }`.

### L-7 · Low · Two unrelated concepts named "calibration" are never disambiguated

**Evidence.** Equipment maintenance: `engine/calibration.ts#CALIBRATION_KINDS`,
`tools/registry/machinery-logistics.ts#calibrateToolEntry`. Claim/band release:
`engine/calibration-registry.ts#CalibrationBand`,
`validity/calibration.ts#CALIBRATION_BANDS`. Forecast calibration:
`tools/registry/info-economy.ts:1364 get_forecast_calibration`. The tool description
and the lat docs use "calibration" for all three without a qualifier.

**Fix.** Rename the release-side concept (e.g. `AcceptanceBand`, `ClaimBand`) or add an
explicit disambiguation sentence to `calibrate_equipment`'s description and to
`lat.md/engine-support.md#Rules and calibration` / `lat.md/validity.md#Calibration and performance`.

### L-8 · Low · The calibration-readiness advisory has no live caller

**Evidence.** `engine/machinery-system.ts#publishCalibrationReadinessAdvisories`
(line 2878) is invoked at line 747 with
`partsLeadTimeSettlementEnabled`/`machineWinterisationGateEnabled` from options, but
`engine/systems.ts#createStandardSystems` calls
`createMachinerySystem({ equipment })` only (lines 190-192), so both flags stay
undefined and no notice is ever emitted. `lat.md/machinery-labor.md` documents this as intentional.

**Fix.** Pass the flags from run config when the feature is meant to be live, or
delete the advisory and its wrapper helpers; if kept, mark them intentional-unwired in
the authority map so "published but never called" is explicit.

### L-9 · Low · The maintainer persona counts a rejected calibration call as "calibration observed"

**Evidence.** `runner/personas.ts#maintenanceProbe` (lines 458-497) calls
`calibrate_equipment` with only `machineId` (477-481 and 489-493).
`tools/registry/machinery-logistics.ts#calibrateToolEntry` requires `kind` and returns
`VALIDATION_ERROR` without it (lines 132-146). `runPersona`'s `invoke` increments
`probes[probe]` regardless of the result (line 780), so the `probes.calibrate >= 1`
signature check (lines 137-141, "Maintenance calibration must be observed") passes on
a failed call. `runPersona` is exported publicly (`public/ops-runner.ts:122`) and used
only by tests.

**Fix.** Pass a valid `kind` (derive it from `calibrationKindsForMachine(machine, context)`
or the machine's catalog kind) and increment `probes[probe]` only when
`toolSucceeded(result.code)`; alternatively assert `rejectedCalls === 0` in the
maintainer signature.

### L-10 · Low · Machine calibration state is exposed raw and undocumented, with no due/overdue projection

**Evidence.** `tools/registry/machinery.ts#machineryToolEntries` → `get_machinery_status`
(line 638) returns `calibrationDays` per machine (line 781), but the tool description
(lines 648-654) never mentions calibration. `engine/observe.ts#buildObservation`
(line 4013) has no machinery calibration view (the only machinery projection is fuel,
line 266). `CALIBRATION_INTERVAL_DAYS` is public in the engine facet but appears in no
tool output.

**Fix.** Add `calibrationDue: [{ kind, lastCalibratedDay, overdueDays }]` per machine
(computed with `calibrationDue`/`calibrationOverdue` from `engine/calibration.ts`) to
`get_machinery_status`, mention calibration in its description, and surface an
overdue count in the day observation or briefing.

---

## Cross-cutting recommendations

1. **One band type and one tolerance formula.** H-2's root cause is two same-name
   types; fixing the type removes the silent semantic mismatch.
2. **Persist both verdicts in one artifact.** H-1, M-1, M-2, L-6 and part of H-2 all
   reduce to "the registry verdict is ephemeral". Writing `{registryGate,
   acceptanceGate, metrics, asOf, hashes}` makes agreement reviewable and lets V8
   cross-check instead of trust.
3. **Recompute governance at the gate, not only at generation.** V8 should call the
   same `deviationReviewFor` the acceptance gate uses (H-1, M-5).
4. **Keep the deliberate red bands visible without dead-ending the workflow.** H-3
   should be fixed by separating "known blocked" from "hard failure", not by deleting
   the gate.
