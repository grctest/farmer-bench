# Stage: season seeds and evidence

Design intent from `lat.md/season-workflows.md` (Planning, Progress and
resume), `lat.md/validity.md` (Publication gates, Nightly harness, Exploits
metamorphic and counterfactual), `lat.md/validity-evidence.md`, `lat.md/scoring.md`
(Rankability and validity gates) and `lat.md/provenance-integrity.md`
(Manifest and result sealing).

## Seed planning

`src/farmbench/season/manager.ts`:

- `#planSeasonAttempts` (118-152) sorts attempts by the stable cross product
  model -> seed -> run number; `runCount` is validated as an integer 1..101
  (127-133), seeds/models are non-blank and unique (125-126).
- `#effectiveSeedFor` (158-164): run 1 keeps the committed seed; run n > 1 is
  `${baseSeed}:replicate:${n}` - pure and deterministic.
- `#assertCommonSeasonSeedSet` (167-182) compares ordered arrays and throws
  `'Season attempts cannot reseed, reroll, or reorder a committed seed set.'`
  A reorder counts as a reseed, which is the strict behavior the docs claim.
- `#commitEffectiveSeedSet` (489+) fingerprints `{seasonId, seeds}` for V1
  fairness evidence; `committedAtIso` is stored but not hashed.
- `#replaceHarnessFailedAttempt` (276+) only replaces an archived harness
  failure and never changes the seed.

## Validity evidence

- Metamorphic: `src/farmbench/validity/metamorphic.ts#METAMORPHIC_RELATIONS`
  (169-230) has exactly 12 relations, and `#REQUIRED_METAMORPHIC_IDS`
  (423-436) lists the same 12 ids. `#metamorphicCoverage` (447-464) fails on a
  missing or duplicated id; `#assertMetamorphicCoverage` (540-549) throws;
  strict executed coverage (`#metamorphicExecutionCoverage`, 496-537) also
  requires the suite to pass with at least two seeds per relation. The 12 are
  GDD warming, planting optimum, feed->milk, feed->gain, round-trip
  non-positive, drained relief, frost, lodging, VPD ordering, wet-spring
  retention, shatter delay and overstocking.
- Nightly harness: `src/farmbench/validity/nightly-harness.ts`
  `#NIGHTLY_EXAMPLE_COUNT = 20_000` (66), `#NIGHTLY_DRIVER_SAMPLES = 2` (69),
  deterministic `harness-*` seeds from a canonical-hash/mulberry32 derivation
  (`#generateHarnessSeeds`, 100), and `blocked` true for zero samples, any
  failure, non-determinism or an out-of-band driver (335-351); `requireMinimums`
  defaults false, so only the release gate enforces the 20,000 minimum.
- Gates: `src/farmbench/validity/gates.ts` evaluates V1-V9 always and V10-V12
  conditionally, V13 always. V5 derives its horizon from the clock contract
  (365 x phases) instead of a literal (`lat.md/validity.md` Publication gates).
  V13 requires executed exploit and metamorphic coverage plus the four engine
  exploit probes. Missing evidence fails closed.
- Calibration: `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`
  (397) are evaluated by `#evaluateCalibrationBands` (1357) and
  `#calibrationAcceptanceGate` (1409); the three open blockers
  (market-analyst-accuracy, market-analyst-bias, waterlogging-onset) stay red.
- Archive identity: `src/farmbench/persistence/archive.ts:149-157` roots the
  sorted path/size/hash tuple list with `canonicalHash`; verification recomputes
  the same root (`#verifyRunArchive`), so export/import/verify share one basis.
- Verification/chain audit: `src/farmbench/engine/verification.ts` derives
  checks, issues, missing records and `auditReady` from persisted outcomes and
  the operations log - no randomness, no wall clock.

## Version pins

`src/farmbench/version.ts`: `VERSION = '0.1.1'`, `ENGINE_VERSION = '0.1.1'`,
`SCHEMA_VERSION = 1`. `ENGINE_VERSION` is stamped into provenance
(`engineBuildHash`) and `cliRunnerIdentity`; it does not enter the state hash.
`lat.md/public-api.md` still says 0.1.0 (finding D-12-05).

## Golden canary

`tests/golden/noop-run.test.ts` advances 24 phases from
`createRun({seed: 'farmbench-noop-golden-v1'})`, asserts the catalog hash and
opening state hash, and compares every sampled state hash against
`tests/golden/canary-hashes.ts`; the final clock is pinned to day 7 morning at
tick 24. It is the in-tree runtime proof of replay identity over that window;
it was not executed in this audit.
