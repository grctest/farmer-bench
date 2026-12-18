# Stage 1 - Orientation

What the agent can learn about the nightly gate before it runs anything, and whether that matches what the code guarantees.

## What the loop expects

An agent that plays a season and then tries to reason about release readiness should be able to answer three questions from the docs alone:

1. What does the nightly harness sample?
2. What makes a nightly report *blocking*?
3. How does a blocking nightly report reach a publish/no-publish decision?

## What the docs say

`lat.md/validity.md:13-17` (`#Nightly harness`) is the authority:

- `runNightlyHarness` runs `NIGHTLY_EXAMPLE_COUNT` (20,000) randomized examples over four probe families, and "smaller counts are smoke samples, not a nightly gate".
- Per day-granularity driver, `NIGHTLY_DRIVER_SAMPLES` (2) seeds are each run twice; determinism is equal terminal hashes and `inBand` uses the driver's own opening NAV.
- The report folds in exploit-bot margin samples, metamorphic failures and real engine create/advance/score checks.
- `blocked` is true for zero samples, any failure, non-determinism or an out-of-band driver, and for below-minimum counts **only when `requireMinimums` is set**.
- `buildNightlyArtifact` wraps the report with `schemaVersion: 1` and a canonical `reportHash`.

`lat.md/validity.md:9-11` describes the gate ladder: V1-V9 and V13 are always on, V10-V12 are conditional, and "V11 is emitted when nightly evidence is supplied and `evaluateNightly` fails closed on a blocked report, a failing baseline gate or zero samples."

`lat.md/validity-evidence.md:7-13` (`#Baselines`) says baseline evidence is parsed and independently recomputed, and that `evaluateBaselineReleaseGate` "blocks release on regression".

`lat.md/scripts-and-tooling.md:63` describes the release order and places "the `--nightly --require-minimums` gate" after the `farmbench publish` step.

The root `README.md` does not mention the nightly gate at all; it only states that "only attempts with clean outcomes and passing evidence can rank" (line 18).

## What the code actually does

- `runNightlyHarness` (`src/farmbench/validity/nightly-harness.ts:256-357`) matches the doc's sampling description, but `days` defaults to 1 and the CLI hardcodes 1 (`scripts/validity-gates.ts:205`), year-granularity drivers are excluded unless `includeYearDrivers` is set (`nightly-harness.ts:310-313`), and no caller ever sets it (only the option declaration and the filter reference the field). The sampled horizon is therefore `[1]` day and 10 of 22 drivers (`LIFECYCLE_DRIVERS`, `src/farmbench/runner/lifecycle-drivers.ts:101-254`).
- `blocked` does include below-minimum counts when `requireMinimums` is true (`nightly-harness.ts:331-343`), but the flag defaults false (`nightly-harness.ts:78-84`).
- `evaluateNightly` (`src/farmbench/validity/gates.ts:644-668`) only reads `blocked`, `baselinePass`, `examples` and `driverSamples`. It never sees `reportHash` or `seedSetHash` - the `ValidityEvidence['nightly']` shape (`gates.ts:285-290`) has no field for them.
- `baselinePass` is not produced by the baseline gate. `collectVerifiedNightlyEvidence` (`src/farmbench/validity/evidence.ts:277-292`) computes it from the same report it is about to return, so it is effectively `!blocked`.
- V11 is *not* in `MANDATORY_GATE_IDS` (`gates.ts:325-336`); only `STRICT_RELEASE_GATE_IDS` includes it (`gates.ts:340-354`), and the CLI publish path defaults to strict (`src/farmbench/cli.ts:275-286`).

## What works

- The docs accurately describe the harness contents and the `requireMinimums` escape hatch.
- The gate vocabulary is coherent: V11 is named "Nightly harness and baseline" (`gates.ts:319`) and rendered as a conditional gate in the release panel (`src/_astro/src/components/play/release-panel.tsx:37`).

## What is broken or missing for an agent

- **F-12 (Low) - docs overstate the V11 contract.** `lat.md/validity.md:11` says V11 is emitted *when nightly evidence is supplied* and fails on *a failing baseline gate*. The code emits V11 whenever a `verifyNightly` verifier exists, force-failing it with `blocked: true` when the verifier returns null (`gates.ts:483-500, 587-589`), and no baseline-gate result is ever assigned to `baselinePass`. An agent that trusts the doc will believe supplying evidence is enough and that the M9-12 baseline is linked to V11; neither is true.
- **F-10 (Medium) - the in-game release panel cannot show the nightly gate.** `src/_astro/src/game/release-evidence.ts:98-104` explicitly marks the V11 row "not published": the nightly report is written to `dist/nightly-report.json` and only `blocked`/`reportHash` reach `dist/release.json`, and neither artifact is stored with the run or served by a route. `src/_elysia/app/src/validity-summary.ts:460` names the wiring step as `validity:gates --collect -> publish`, omitting the nightly step entirely.
- Orientation also omits the fact that the release's collection step cannot pass V11/V13 (see `07-release-wiring.md`, F-01), so an agent reading the docs would expect a green nightly to be usable when it is not.

## How to fix

1. Make `lat.md/validity.md:11` match the code: state that V11 is force-evaluated whenever a nightly verifier is present, that a null verifier fails it closed, and that `baselinePass` must be supplied from the baseline gate (and wire that).
2. Publish the nightly result with the run (or a route serving `dist/nightly-report.json`) and replace the "not published" row in `release-evidence.ts` with the actual sample counts, seed-set hash and failure groups.
3. Document the release ordering and the artifact-consumption story in `lat.md/scripts-and-tooling.md:63` only after the release path is made reachable.
