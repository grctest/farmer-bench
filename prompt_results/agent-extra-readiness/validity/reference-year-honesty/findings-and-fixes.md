# Findings and fixes - reference-year honesty

All findings are **source-verified** or **committed-artifact** evidence. No runtime probe was run.

Summary: 0 Critical, 1 High, 4 Medium, 4 Low.

## High

### RY-01 - The V5 publication gate is not fed by the reference-year recomputation

- **Where:** `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (`:137-142`) -> `#evaluateReference` (`:841-854`) has no producer: repository-wide search finds only the gate, `evidence.ts` pass-through (`:84,134-136,271,312`) and the scripts base normalizer (`scripts/validity-gates.ts:433,481`). `scripts/reference-year-common.ts#computeReferenceAttempts` (`:22-59`) does not import the validity gates.
- **Why:** V5 is mandatory (`gates.ts:287-298`) and only checks `ticks === 1460`, a finite `navCents` and a caller-supplied `viable` boolean (`:846-849`). The one real 365-day reference recomputation in the repo never emits that evidence, so V5 can pass on hand-written JSON while the honest numbers sit in `docs/reference/scripted-year-baseline.json`.
- **Fix:** have `computeReferenceAttempts` (or the checker) return `ReferencePolicyEvidence` derived from the run - ticks from the terminal clock, `navCents` from `score.terminal.total`, `viable` from completion/not-bankrupt - and wire it into `buildValidityEvidence` as `referencePolicy`.
- **Positive regression scenario:** a reference run that ends bankrupt yields `viable: false` and V5 fails.
- **Negative regression scenario:** the committed three-seed reference still passes V5.

## Medium

### RY-02 - Artifact metadata fields are never validated

- **Where:** `scripts/check-reference-year.ts` reads only `kind`, `years`, `attempts`, `scenarioSeed`, `mechanicBands`, `mechanicScenarios`, `lensCounterfactuals` (`:142-151,259-336`); `scripts/reference-year.ts:57-63` also records `schemaVersion`, `driver`, `ruleset`, `days`, `allFields`, `seeds`.
- **Why:** an artifact can claim `driver: 'noop_loop'`, `days: 200` or a different `seeds` list and still verify if attempts match. The recorded metadata is not evidence.
- **Fix:** validate the whole artifact shape on read and compare those metadata fields to expected constants.
- **Positive regression scenario:** an artifact with `days: 200` fails.
- **Negative regression scenario:** the committed artifact passes.

### RY-03 - Published mechanic bands are never applied

- **Where:** `scripts/check-reference-year.ts:262-287` compares band constants only; `scripts/reference-year.ts:48-53` publishes `minTerminalNavRatio: 0.5`, `maxTerminalNavRatio: 3`.
- **Why:** the scenario NAV ratio (`terminalNavCents / openingNavCents`, both recorded at `reference-year.ts:38-39`) is never computed, so a scenario outside its published band still passes. The band is a metric that cannot change a decision.
- **Fix:** compute the ratio from the recorded/recomputed scenario NAVs and assert it lies in the band.
- **Positive regression scenario:** a scenario with terminal NAV 10× opening fails.
- **Negative regression scenario:** current scenarios pass.

### RY-04 - The harvested-lot field is a constant zero in the committed artifact

- **Where:** `docs/reference/scripted-year-baseline.json` attempts (`harvestedCropLots: 0` for seeds 1-3) <- `src/farmbench/runner/scripted.ts:992-996` filters `harvestedLotRecords` by `cropRotationIds = SCRIPTED_CROP_ROTATION` (`corn_early`, `soybean`, `:31`).
- **Why:** the driver throws unless planting and harvest started (`scripted.ts:925-989`), yet the published count is 0 for every seed, so the "harvested-lot count" drift check compares 0 to 0 and cannot detect a harvest-accounting regression. Either harvested lot ids never match the crop-id filter or the field measures something other than harvested lots.
- **Fix:** identify the harvested lot `productId` values and filter on the crop's produce ids (or count harvest reports directly); assert a nonzero count in the committed artifact.
- **Positive regression scenario:** a driver that stops harvesting fails because the count drops.
- **Negative regression scenario:** the corrected artifact records the real nonzero count.

### RY-05 - Recorded mechanic-scenario NAV/profit fields are never compared

- **Where:** `scripts/reference-year.ts:32-45` records `seed`, `openingNavCents`, `terminalNavCents`, `profitCents`, `targetAccount`, `toolCodes`; `scripts/check-reference-year.ts:289-330` compares only `finalHash`, `ledgerBalanced`, `targetValueFlowCents`, `outcome` and `core`.
- **Why:** a reporting-only regression that changes NAV/profit without changing `finalHash` is invisible, and `--explain` shows a misleadingly complete diff.
- **Fix:** compare every recorded scenario field against the fresh scenario result.
- **Positive regression scenario:** a tampered `terminalNavCents` fails.
- **Negative regression scenario:** the committed artifact passes.

## Low

### RY-06 - Partial mode duplicates the reference loop

- **Where:** `scripts/check-reference-year.ts#boundedReferenceAttempts` (`:55-70`) duplicates `scripts/reference-year-common.ts#computeReferenceAttempts` (`:22-59`).
- **Why:** two copies of the same run/record logic can drift; partial mode also takes `years` from the artifact (`check-reference-year.ts:119`) while full mode uses the hardcoded 1.
- **Fix:** add `limit`/`years` options to `computeReferenceAttempts` and delete the duplicate.
- **Positive regression scenario:** a partial run and a full run agree on seed 1.
- **Negative regression scenario:** default full run unchanged.

### RY-07 - `readReferenceArtifact` performs no shape validation

- **Where:** `scripts/reference-year-common.ts:62-67`.
- **Why:** a `null` artifact fails later with an unhelpful TypeError, and an array artifact produces confusing drift messages.
- **Fix:** validate with a schema or `decodeJsonArtifact` and throw a named error.
- **Positive regression scenario:** `null` produces "reference artifact must be an object".
- **Negative regression scenario:** the committed artifact parses.

### RY-08 - The profitability floor constant is duplicated in a test

- **Where:** `scripts/check-reference-year.ts:26` and `tests/unit/consequence-economics-calibration.test.ts:47` both define `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`.
- **Why:** the test cannot import the script without executing the check, so the two values can drift.
- **Fix:** move the check into an importable module with a `main()` guard and share the constant.
- **Positive regression scenario:** changing the floor fails the test until both agree.
- **Negative regression scenario:** the shared constant passes.

### RY-09 - Scenario band constants are duplicated between generator and checker

- **Where:** `scripts/reference-year.ts:19-22` and `scripts/check-reference-year.ts:18-21` (`SCENARIO_BAND_BASIS`, min/max ratios).
- **Why:** intentional drift detection, but a change to one side fails the check for the wrong reason (constant mismatch rather than scenario drift) and the values are not sourced from one place.
- **Fix:** export the constants from `reference-year-common.ts` and use them in both scripts.
- **Positive regression scenario:** changing a band in one place is impossible.
- **Negative regression scenario:** both scripts produce the same artifact.
