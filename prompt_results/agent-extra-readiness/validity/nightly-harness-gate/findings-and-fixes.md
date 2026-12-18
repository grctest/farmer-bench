# Findings and fixes

16 findings for the nightly-harness-gate lens, ranked by severity. Every finding cites a file/symbol pair and its live-caller chain; no finding depends on a test run (the audit was static per the operator brief).

**Severity counts:** Critical 1 · High 3 · Medium 7 · Low 5

---

## F-01 - Critical - The release workflow can never reach its `nightly-gate` step

**Where:** `scripts/release.ts#RELEASE_COMMANDS` (`:140-157`) → `scripts/validity-gates.ts#runCollection` (`:681-687`) → `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:125-136, 151-152`) → `src/farmbench/validity/gates.ts#evaluateValidityGates` (`:483-500, 587-589`) → `#evaluateNightly` (`:644-668`) / `#evaluateCoverage` (`:1098-1129`).

**Caller chain:** `RELEASE_COMMANDS` runs `validity-gates --collect ... --baseline committed`. `runCollection` builds production verifiers **without** `collectHarnessEvidence`, so `collectHarness = false` and both `verifyNightly` and `verifyExecutedCoverage` return `null`. `evaluateValidityGates` then force-emits V11 as `{blocked:true, baselinePass:false, examples:0, driverSamples:0}` whenever a nightly verifier exists but returns null, and `evaluateNightly` can never pass because `verified` requires `recomputed !== null`. V13 fails for the same reason (`evaluateCoverage` requires a non-null executed-coverage result). `report.publishable` is false, `publishable` in `runCollection` is false, the step returns 1, and `runReleaseWorkflow` stops with `blockedBy: 'validity-gates'`.

**Evidence:** `runCollection` calls `createProductionVerifiers(productionInputFromArgs(args))` with no harness option (`validity-gates.ts:681-683`); `productionInputFromArgs` returns only season seed/salt and archive dirs (`:512-533`). Supplying `nightly` through `--base` does not help: the verifier still returns null, so `verified` is false.

**Impact:** The nightly gate, publish gate and the nightly artifact are all unreachable in the release. No release can ever succeed or fail because of the nightly gate.

**Fix:** In `scripts/validity-gates.ts#runCollection`, pass `collectHarnessEvidence: true` (or a new `--collect-harness` flag, added to the release command at `release.ts:140-157`), or have `runCollection` build V11 evidence from the persisted `dist/nightly-report.json` with a verifier that reads it. Prefer running the nightly once early in the release and verifying against that single artifact.

---

## F-02 - High - The nightly artifact is never compared with a committed baseline, and V11's `baselinePass` is self-referential

**Where:** `src/farmbench/validity/nightly-harness.ts#nightlyEvidenceFrom` (`:384-411`), `#buildNightlyArtifact` (`:422-432`); `src/farmbench/validity/gates.ts#ValidityEvidence.nightly` (`:285-290`), `#evaluateNightly` (`:644-668`); `src/farmbench/validity/evidence.ts#collectVerifiedNightlyEvidence` (`:277-292`); `scripts/validity-gates.ts#runNightly` `--check` branch (`:219-257`).

**Caller chain:** `buildNightlyArtifact` is called only by `scripts/validity-gates.ts#runNightly` (`:208`). The `--check` comparison exists only inside `runNightly` and is never passed by `RELEASE_COMMANDS` (`release.ts:171-183`). `nightlyEvidenceFrom` reduces the report to `{blocked, baselinePass, examples, driverSamples}` - dropping `reportHash`, `seedSetHash`, `driversSampled` and `horizonsSampled` - and `evaluateNightly` compares only those fields. `collectVerifiedNightlyEvidence` computes `baselinePass` from the very report it returns: `!blocked && examples >= NIGHTLY_EXAMPLE_COUNT && no failures && all drivers deterministic/inBand`, which (with `runReleaseNightlyHarness` already throwing below minimums) is equivalent to `!blocked`.

**Evidence:** No nightly baseline artifact is committed anywhere (search of tracked JSON; `/dist/` is gitignored at `.gitignore:5`). `scripts/unused-exports-baseline.json:239-241` lists the artifact/seed helpers as unconsumed exports. `productionVerifiersSatisfied` (`production-verifiers.ts:267-275`) only re-checks `blocked`/`baselinePass`.

**Impact:** A regression that still passes the absolute checks and the wide driver bands is invisible. The gate's central promise - "can block a release on regression" - is not implemented.

**Fix:** Commit a nightly baseline (e.g. `docs/reference/nightly-baseline.json`), add `--check <that file>` to the release nightly command, add `reportHash` and `seedSetHash` to `ValidityEvidence['nightly']` and compare them in `evaluateNightly`, and set `baselinePass` from `evaluateRecomputedBaselineReleaseGate` instead of the report itself.

---

## F-03 - High - The nightly never samples the 365-day season or the year-granularity drivers

**Where:** `scripts/validity-gates.ts#runNightly` (`:201-207`), `src/farmbench/validity/nightly-harness.ts#runNightlyHarness` (`:310-313, 353-354`), `NightlyHarnessOptions.includeYearDrivers` (`:71-85`), `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` (`:101-254`).

**Caller chain:** `runNightly` calls `runNightlyHarness({masterSeed, examples, driverSamples, days: 1, requireMinimums})`. The drivers filter keeps only `granularity === 'day'` unless `includeYearDrivers === true`, and a repo-wide grep shows no caller ever sets it. So `horizonsSampled` is always `[1]` and `yearDriversIncluded` is always `false`.

**Evidence:** 10 of 22 drivers are day-granularity; the 12 year drivers (including `survivalist`, `scripted_farm_year`, `crops_only`, `environmental_steward`) never run. `engineSampleDays` is 1 on the CLI path and 7 only via the production verifier (`production-verifiers.ts:134`).

**Impact:** A regression that only manifests over a full season or in a year-granularity driver is not sampled by the nightly. The only 365-day check is the separate three-driver baseline gate (F-02 / stage 6).

**Fix:** Add `--days` and `--include-year-drivers` to `runNightly`, thread them into `runNightlyHarness`, and have the release nightly include at least `survivalist` and `scripted_farm_year` over 365 days. Record horizon and driver list in V11 evidence.

---

## F-04 - High - The release `validity-publish` step cannot pass V10 (or strict V12), a second unconditional blocker

**Where:** `scripts/release.ts#RELEASE_COMMANDS` publish step (`:158-170`) → `src/farmbench/cli.ts` publish branch (`:275-314`) → `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`:63-149, 171-191`) → `src/farmbench/validity/gates.ts#evaluateRankedSample` (`:625-642`) → `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS` (`:9`).

**Caller chain:** The release runs `farmbench publish --evidence dist/validity-evidence.json --collect-harness` with no `--board`. `evaluatePublicationGate` always emits V10 (`:171-183`) and sets `verifyRankedAttemptCount: () => rankedAttemptCount ?? null`, where `rankedAttemptCount` comes only from `--board` (`:78, 87-90, 186-191`). `evaluateRankedSample` fails for counts below 5 and when the verifier returns null, so V10 always fails with 0. The CLI defaults to the strict profile (`cli.ts:280`), which requires V12 too (`publish-gate.ts:94-102`, `gates.ts:340-361`); the flattened `--collect` evidence cannot carry a disclosure section because `normalizeEvidenceBase` accepts only `v1`-`v10` (`validity-gates.ts:435-479, 460-471`).

**Impact:** Even with F-01 fixed, the release stops at `validity-publish` (exit 2) before the nightly step.

**Fix:** Pass `--board <board.json>` in the release publish command, or restrict V10 to non-dry-run profiles; carry V12 disclosure evidence through collection (or a `--disclosure-evidence` flag on publish).

---

## F-05 - Medium - `dist/release.json`'s nightly entry is advisory, stale-able and in practice never written

**Where:** `scripts/release.ts#writeReleaseJson` (`:453-527`, nightly at `:469, 511-518`), `#runReleaseWorkflow` (`:304-313`).

**Caller chain:** `runReleaseWorkflow` → `writeReleaseJson` returns early unless `dist/validity-evidence-collection.json` has `publishable: true` (`:458-468`) - impossible while F-01 holds. When reached, the nightly block is `{blocked, reportHash}` read from `dist/nightly-report.json` with no freshness binding; a stale file from a previous run would be reported as current. The `checks` list contains `nightly-gate` only if the step ran.

**Impact:** The agent never sees the nightly gate as a blocking entry in the release result; what is recorded cannot change a decision and may not even be from this run.

**Fix:** Make the nightly artifact part of the release decision (baseline comparison, `ok` false on mismatch), include `seedSetHash`, sample counts and failure groups, bind it to the current run (input hashes/mtime), and serve `release.json` so it is observable.

---

## F-06 - Medium - Lowered sample counts exit 0 by default and emit a nightly-looking artifact

**Where:** `src/farmbench/validity/nightly-harness.ts#runNightlyHarness` (`:78-84, 331-334`), `#runReleaseNightlyHarness` (`:359-382`), `scripts/validity-gates.ts#runNightly` (`:188-207`).

**Caller chain:** `runNightly` calls `runNightlyHarness`, not `runReleaseNightlyHarness`; `requireMinimums` is only true when the operator passes `--require-minimums`. `bun run validity:gates -- --nightly --examples 5 --driver-samples 1` therefore writes a `kind: 'nightly_gate'` envelope with `blocked: false` and exits 0. The strict wrapper that forces minimums and throws is bypassed entirely.

**Impact:** A smoke artifact is indistinguishable from a gate artifact by shape, and can be mistaken for a baseline by `--check` or a reviewer.

**Fix:** Call `runReleaseNightlyHarness` from `runNightly`; default `requireMinimums` to true; tag below-minimum output `kind: 'nightly_smoke'`.

---

## F-07 - Medium - Driver `inBand` uses wide provisional ratio bands

**Where:** `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (`:297-434`), `#driverWithinBand` (`:437-455`).

**Caller chain:** `runNightlyHarness` (`:314-330`) calls `driverWithinBand(driver.id, opening, first.navCents)` for each sample. Every band declares `basis: 'provisional-interim'`; most allow terminal/opening NAV ratios of 0.3 to 3.0 (0.5 to 1.5 for `null`/`noop_loop`).

**Impact:** A 60-70% NAV collapse on most day drivers is still "in band", so the nightly's only settlement check is nearly insensitive.

**Fix:** Replace provisional ratios with committed per-driver NAV/hash expectations (like `COMMITTED_BASELINE_GATE_INPUT`) or tighten bands per driver with recorded calibration.

---

## F-08 - Medium - 20,000 examples exercise four pure helpers; engine coverage is one seed for 1-7 days

**Where:** `src/farmbench/validity/nightly-harness.ts#checkRandomizedExample` (`:119-176`), `#checkEndToEndExample` (`:178-227`), `#runNightlyHarness` (`:298-301`).

**Caller chain:** `runRandomizedExamples` → `checkRandomizedExample` rotates `roundTripNetCents`, `frostKillFactor`, `wetSpringRetention`, `moistureCoupledHarvestLossPct` by `index % 4` (`CHECK_NAMES`, `:249`). The only engine check is `checkEndToEndExample('${masterSeed}:end-to-end', engineSampleDays)` - two `createRun`s advanced `engineSampleDays * PHASES_PER_DAY` ticks, one score reconciliation and one snapshot hash.

**Impact:** Volume is not coverage: a regression in tools, dispatcher, markets, finance or any crop system is not sampled by the 20,000 examples; the single 1-7 day engine sample is a smoke test.

**Fix:** Drive the example families through `createRun`/`invokeTool` on short horizons (or property-test engine invariants), and add several end-to-end seeds with multi-week horizons.

---

## F-09 - Medium - The nightly CLI envelope omits two failure groups

**Where:** `scripts/validity-gates.ts#runNightly` output object (`:258-271`).

**Caller chain:** `runNightly` builds `{kind, ...scope, blocked, reportHash, artifactCheck?, exampleFailures (first 20), metamorphicFailures, exploitViolations, driverSamples, artifact}`. `endToEndFailures` and per-sample `marginHeld` are absent from the envelope; `exampleFailures` is truncated with no remainder count.

**Impact:** A reviewer of stdout or `dist/nightly-report.json` cannot see an end-to-end failure or which exploit seed failed without parsing the nested `artifact.report`.

**Fix:** Add `endToEndFailures`, `exploitSamples`, and `exampleFailureCount` to the envelope (`:258-271`).

---

## F-10 - Medium - The nightly result is not observable in the farm

**Where:** `src/_astro/src/game/release-evidence.ts#NOT_PUBLISHED_RELEASE_EVIDENCE` V11 row (`:98-104`), `src/_elysia/app/src/validity-summary.ts#buildEvidenceCompleteness` (`:457-520`).

**Caller chain:** The release report is not stored with the run and no route serves `dist/nightly-report.json` or `dist/release.json`; the release panel (`src/_astro/src/components/play/release-panel.tsx:249-268`) renders the static "not published" list. `validity-summary.ts:460-518` hardcodes `releaseConsults: true` with the step label `validity:gates --collect -> publish` - a claim not derived from `RELEASE_COMMANDS`, and one that omits the nightly step.

**Impact:** An agent playing the farm cannot see whether the nightly ran, what it sampled, or why it failed.

**Fix:** Persist the nightly gate result with the release/run record, expose it through the API, replace the static V11 row with the real values, and derive `releaseConsults` from the actual workflow.

---

## F-11 - Medium - The nightly runs repeatedly per release and nothing persists

**Where:** `scripts/release.ts#RELEASE_COMMANDS` (`:158-183`), `src/farmbench/validity/production-verifiers.ts` (`:131-136`), `src/farmbench/validity/evidence.ts#collectVerifiedNightlyEvidence` (`:277-292`), `.gitignore:5`.

**Caller chain:** One release runs the full nightly inside `validity-publish` (`--collect-harness`) and again in `nightly-gate`; the JSON-evidence path (`validity-gates.ts:146-149`) and `--self-check` (`:391-396`) each run it again. Each invocation is independent; artifacts land in the gitignored `dist/`.

**Impact:** Wasted compute, and no shared artifact means the publish decision and the nightly report can never be tied together or compared across runs.

**Fix:** Run the nightly once, persist the artifact at a tracked path, and reuse it for V11 verification and the release report.

---

## F-12 - Low - Docs overstate the V11 contract

**Where:** `lat.md/validity.md:11` (`#Publication gates`), `scripts/validity-gates.ts:82-83` (help).

**Evidence:** The doc says V11 is emitted "when nightly evidence is supplied" and fails on "a failing baseline gate". The code emits V11 whenever a nightly verifier exists and force-fails it when the verifier returns null (`gates.ts:483-500, 587-589`), and no baseline-gate result is ever assigned to `baselinePass` (`evidence.ts:277-292`). The help says `--out` writes "the full artifact", but `runNightly` writes the envelope.

**Impact:** An agent forms the wrong model of when V11 applies and what it checks.

**Fix:** Update `lat.md/validity.md:11` and the `--out` help to match the code (after fixing the underlying behaviour, document the intended contract).

---

## F-13 - Low - The release nightly is not pinned to a seed and exposes no horizon knobs

**Where:** `scripts/release.ts#RELEASE_COMMANDS` nightly step (`:171-183`), `scripts/validity-gates.ts#runNightly` (`:184-207`).

**Evidence:** The release command passes no `--master-seed`, so the master seed is `'nightly'` (`nightly-harness.ts:259`); the prompt's suggested `--master-seed 1` is only a manual option. There is no CLI option for `days`, `includeYearDrivers` or `engineSampleDays`.

**Impact:** The release gate's seed set is an implicit default rather than a reviewed commitment, and its scope cannot be widened from the CLI.

**Fix:** Add `--master-seed`, `--days`, `--include-year-drivers` and `--engine-sample-days` to `runNightly`, and pin the release command explicitly.

---

## F-14 - Low - Harness exceptions produce no structured artifact

**Where:** `scripts/validity-gates.ts#runNightly` (`:201-207`), `src/farmbench/runner/lifecycle-drivers.ts#driverWithinBand` (`:437-455`).

**Evidence:** `runNightly` does not catch errors from `runNightlyHarness`; `driverWithinBand` throws `RangeError` on non-positive opening NAV and `runLifecycleDriver` failures propagate. The process exits nonzero but writes no `BlockingReport`.

**Impact:** A crash in the nightly is not reviewable as a blocking report and `--out` stays empty.

**Fix:** Catch in `runNightly`, synthesize a blocked report with an `endToEndFailures` entry, and still write `--out`.

---

## F-15 - Low - The nightly artifact has no real consumer

**Where:** `scripts/unused-exports-baseline.json:239-241`, `src/farmbench/validity/nightly-harness.ts:413-432`.

**Evidence:** `buildNightlyArtifact`, `generateHarnessSeeds` and `runRandomizedExamples` are listed as unused exports; `NightlyArtifact` is consumed only by `scripts/validity-gates.ts#runNightly`, which prints/writes it. No code reads it back for a decision except the optional `--check` branch.

**Impact:** The "content-hashed artifact" is a write-only record.

**Fix:** Add the baseline consumer (F-02) and remove the baseline entries once the artifact participates in a decision.

---

## F-16 - Low - Nothing schedules the nightly

**Where:** repo root (no CI workflow, cron or scheduler config), `package.json` scripts (`validity:gates`, `release`).

**Evidence:** `validity:gates --nightly` runs only inside the manual release dry run or by hand; there is no `.github/workflows` or equivalent.

**Impact:** A "nightly" gate that never runs nightly cannot catch regressions between releases.

**Fix:** Add a scheduled CI job (or a documented operator cron) that runs the nightly with `--check` against the committed baseline and uploads the artifact.
