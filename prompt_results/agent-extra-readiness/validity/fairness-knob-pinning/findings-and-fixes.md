# Findings and fixes

Re-derived on 2026-12-29 for `prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md`.
Evidence classes: `source-verified` (file/symbol + live caller) and `runtime-probed` (seed `1` probes under `probes/`).

## Suspected seam checked first — not present

`ValidityEvidence` sections are optional in type only. `evaluateValidityGates`
(`src/farmbench/validity/gates.ts:566`) returns `missing()` for every absent
section and `validityReleaseReport` (`gates.ts:702`) requires the strict V1–V13
profile. Runtime probe: omitting `v1` yields V1 `pass:false`
(`required evidence was not supplied`), and `farmbench publish` exits 1 with
`allowed:false` (see 06 and 07). **No fail-open on a missing section.**

---

## F1 — CRITICAL — V1 fairness is unsatisfiable on the production verifier path

- **Where:** `src/farmbench/validity/gates.ts#evaluateFairness` (line 813),
  `src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts` (line 199),
  `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (line 111).
- **Why:** `evaluateFairness` compares each `model.seedSetHash` to
  `evidence.committedSeedSetHash` (mismatches) **and** to the verifier's
  recomputed seed-set hash (`fairnessVerified`). Production supplies
  `recomputeCommittedSeedSetHash = () => commitSeasonSeed(seed)` (sha256 of
  `salt\0seed`, `src/farmbench/engine/season-seed.ts#commitSeasonSeed`), while
  `fairnessRecomputationFromAttempts` computes
  `canonicalHash({domain:'farmbench-fairness-seed-set-v1', seeds})`. The two
  hashes can never be equal.
- **Live-caller chain:** `cli.ts#runCli` `validity|publish` →
  `publish-gate.ts#evaluatePublicationGate` → `production-verifiers.ts#createProductionVerifiers`
  → `gates.ts#evaluateFairness`.
- **Runtime probe:** `probes/probe-v1-production-commitment.seed1.ts` — with
  `seed='1'`, `commitSeasonSeed('1') = 2215e8…`, fairness-domain hash
  `0c6ca7…`: using the commitment gives `fairness=mismatch; mismatches=none`;
  using the fairness hash gives `fairness=match; mismatches=model-a`. Both fail.
  CLI: `farmbench validity evidence-committed-seedset.json --season-seed 1 --attempts attempts-seed1.json`
  exits 1 with `fairness=mismatch`.
- **Fix:** in `evaluateFairness`, treat `committedSeedSetHash` as the season-seed
  commitment check only, and compare `model.seedSetHash` to the fairness-domain
  recomputation (not the commitment). Alternatively compute both from the same
  domain function in `production-verifiers.ts` / `evidence.ts`.

## F2 — CRITICAL — Four fairness pin hashes are never produced, checked or required to be non-empty

- **Where:** `src/farmbench/validity/gates.ts#FairnessModelEvidence` (line 60)
  `startStateHash`, `promptHash`, `toolsHash`, `settingsHash`;
  `gates.ts#evaluateFairness` (line 813); `src/farmbench/validity/disclosure.ts#assertFairnessSettings` (line 228).
- **Why:** only equality across models is checked; no length check, no
  recomputation. A repo-wide search finds these four names only in the type
  definitions and the two comparison functions — no producer, no verifier hook.
- **Runtime probe:** `probes/probe-fairness-gate.seed1.ts` — all four set to `""`
  still returns V1 `pass:true`; fabricated `startStateHash` values also pass;
  `assertFairnessSettings` accepts empty pin hashes.
- **Fix:** compute the four hashes in
  `production-verifiers.ts#createProductionVerifiers` (from `stateHash`,
  canonical prompt template, `exportToolSchemas()`, `canonicalModelSettingsJson`),
  add them to `FairnessRecomputation`, require non-empty strings in
  `evaluateFairness`, and reuse in `assertFairnessSettings`.

## F3 — HIGH — The catalog is an observing knob that V1 cannot pin

- **Where:** `src/farmbench/validity/gates.ts#FairnessModelEvidence` (no
  `catalogHash`); `src/farmbench/validity/evidence.ts#fairnessRecomputationFromAttempts`
  ignores `runConfigIdentity.catalogHash`; `src/farmbench/season/attempt.ts#attemptRunConfigIdentity`
  does carry `catalogHash`.
- **Why:** catalog rows drive prices, crop definitions, ecosystem-program terms
  and calibration in `buildObservation` through
  `src/farmbench/engine/observe-views.ts#bindObservationCatalog`. Two models on
  different catalogs would pass V1 if their `rulesHash` matched. A board-level
  check exists (`src/farmbench/runner/results.ts#buildLeaderboard` refuses mixed
  `catalogHash`), but V1 itself cannot show which catalog each model ran.
- **Runtime probe:** `probes/probe-catalog-coverage.seed1.ts` — bumping
  `ecosystemMarkets.programs[0].credit_price_cents` changes the seed-1
  observation hash (`9aad…` → `01b0…`) and `attemptRunConfigIdentity.catalogHash`,
  while `FairnessModelEvidence` has no catalog field.
- **Fix:** add `catalogHash: string` to `FairnessModelEvidence`, compare it
  across models and against the committed catalog hash, and recompute it from
  `AttemptManifest.runConfigIdentity.catalogHash`.

## F4 — HIGH — No fairness evidence collector; the season path never wires a fairness verifier

- **Where:** `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`
  (line 471; V6/V7/V9/V13 only), `src/farmbench/season/reports.ts#collectSeasonEvidence`
  (line 508; V3/V6/V7 only), `src/farmbench/season/cli.ts:317` (creates
  production verifiers with `seasonSeed` and `archiveDirectories` only — no
  `attempts`), `src/farmbench/validity/publish-gate.ts#fairnessAttemptsFromManifest`
  (line 524) exists but is never used by the season path.
- **Why:** adding a V1 section to a season is impossible without hand-writing
  it, and even then `verifyFairness` is null and V1 fails as `unavailable`.
- **Runtime probe:** seed-1 mock season (`--provider mock --model mock-1 --runs 1 --days 3`)
  wrote `stance`, `inspectionProbability`, `runConfigIdentity` and
  `promptTemplateHash` into the attempt manifest but no V1 section; the season
  validity step fails earlier anyway (F7).
- **Fix:** add `collectFairnessEvidence(attempts)` that maps `AttemptManifest[]`
  to `ValidityEvidence['v1']`, call it from `collectAutomatedValidityEvidence`
  and from `season/cli.ts`, and pass
  `attempts: fairnessAttemptsFromManifest(...)` to `createProductionVerifiers`
  in the season path.

## F5 — MEDIUM — `--observability missing` is an advertised knob that crashes every run

- **Where:** `src/farmbench/cli/commands/run.ts` (`--observability` enum includes
  `missing`), `src/farmbench/runner/observability.ts#OBSERVABILITY_LEVELS`,
  `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 218-224), catalog
  `src/farmbench/catalog/data/run-modes/modes.json#observability_levels` (only
  `full|noisy|delayed`).
- **Why:** `resolveRunConfig` throws when the catalog has no matching level.
- **Runtime probe:** `probes/probe-orientation-inventory.seed1.ts` —
  `createRun({seed:'1', observability:'missing'})` → `RangeError: unknown
  observability level: missing`.
- **Fix:** add a `missing` row to `modes.json#observability_levels` (and
  `FALLBACK_OBSERVABILITY`), or remove `missing` from the CLI enum and the
  `ObservabilityLevel` type if it is scenario-only (as
  `lat.md/runner-scripts.md` implies).

## F6 — MEDIUM — The agent is not shown which knobs change its observation or which evidence pins them

- **Where:** `src/farmbench/tools/registry/observe.ts#get_validity_status`
  (line 385) returns gate ids, strict ids, schema rollout, authority, catalog
  provenance and the publication command; `src/farmbench/engine/observe.ts#buildObservation`
  (line 5509) emits no `runConfig` or fairness fields.
- **Runtime probe:** `probes/probe-orientation-inventory.seed1.ts` — validity
  status mentions none of observability/difficulty/perturbation/stance/
  inspection; `get_observation` has `hasRunConfig=false`, `fairnessFields=[]`.
- **Fix:** add `knobs: [{id, value, evidence}]` to `get_validity_status` and
  project the run's `observability`/`perturbation`/`difficulty` into
  `get_observation`.

## F7 — MEDIUM — Season publication blocks on a fresh data dir (`ENOENT /results`)

- **Where:** `src/farmbench/runner/results.ts#loadRunResultRecords` (line 997)
  `readdir(resultsDirectoryPath(dataDir))` throws ENOENT when `results/` does
  not exist; called from `src/farmbench/season/cli.ts:298` before the gates.
- **Runtime probe:** `farmbench season --provider mock --model mock-1 --seed 1 --runs 1 --days 3`
  on a fresh `FARMBENCH_DATA_DIR` exits 1 with
  `Season validity evidence failed: ENOENT: no such file or directory, scandir '…/results'`.
- **Fix:** create `results/` at season start or catch ENOENT in
  `loadRunResultRecords` and return `[]`.

## F8 — LOW — `assertFairnessSettings` has no live caller and accepts empty pin hashes

- **Where:** `src/farmbench/validity/disclosure.ts#assertFairnessSettings`
  (line 228); present in `scripts/unused-exports-baseline.json:227`; no caller
  in `src/` or `scripts/`.
- **Runtime probe:** `probes/probe-fairness-gate.seed1.ts` — returns without
  error for empty pin hashes.
- **Fix:** make it the single shared comparison used by `evaluateFairness`, or
  delete it; in either case add the non-empty pin checks from F2.

---

## Priority order

1. F1 (V1 cannot pass, so nothing can publish).
2. F2 (the pins are not real pins).
3. F3 (catalog unpinned).
4. F4 (no collector / season verifier).
5. F5/F6/F7/F8.

## Note on non-findings

- Missing V1 section fails closed — confirmed (`evaluateValidityGates`).
- Unset run knob fails closed — confirmed.
- Missing verifier fails closed — confirmed.
- Publication is withheld on failure — confirmed (`publish` exit 1, and season
  skips `writeLeaderboardStrict`).


---

## Implementation status

Implemented against the root causes listed above. Regression tests were added/updated for each finding.

| Finding | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| F1 | CRITICAL | FIXED | `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (seed-set verifier now returns the single fairness-domain hash), `src/farmbench/validity/gates.ts#evaluateFairness` (commitment check uses that verifier while `committedSeedCommitment` stays separately verified) | `probe-implementation-verification` `F1_v1WithProductionVerifiers.pass=true`; `tests/unit/validity/mandatory-gates-fail-closed.test.ts` ("V1 separates the seed-set hash from the season-seed commitment") passes |
| F2 | CRITICAL | FIXED | `gates.ts#FairnessModelEvidence` / `FairnessRecomputation` carry `startStateHash`, `promptHash`, `toolsHash`, `settingsHash`; `evidence.ts#fairnessRecomputationFromAttempts` recomputes start-state, prompt template, tool-schema and settings hashes from manifests; `gates.ts#evaluateFairness` requires non-empty pins and recomputed-hash equality; `disclosure.ts#assertFairnessSettings` rejects empty pins | `F2_emptyPins.pass=false` (`pinHashesPresent=false`), `F2_fabricatedStartState.pass=false` (`fairness=mismatch`); `validity-gates.test.ts` ("V1 rejects empty or fabricated pin hashes") passes |
| F3 | HIGH | FIXED | `gates.ts#FairnessModelEvidence.catalogHash`; `evidence.ts#fairnessRecomputationFromAttempts` reads `runConfigIdentity.catalogHash`; `evidence.ts#fairnessBundleFromSeason` pins it; `evaluateFairness` compares across models and to recomputed values; `assertFairnessSettings` includes it | `F3_catalogHashOnRecord=true`; `F3_catalogMismatch.pass=false`; `validity-gates.test.ts` ("V1 rejects models that observed different catalogs") passes |
| F4 | HIGH | FIXED | `evidence.ts#fairnessBundleFromSeason`; `evidence.ts#collectAutomatedValidityEvidence` accepts `fairnessAttempts`; `season/cli.ts` builds V1 from `result.manifests` and passes `attempts: fairnessAttemptsFromManifest(...)` to `createProductionVerifiers`; `season/attempt.ts` and `season/manifests.ts` record `startStateHash`, `modelSettings`, `catalogHash` | `F4_bundlePins` all true; `stance-evidence.test.ts` ("fairnessBundleFromSeason drives V1 once a separability verdict is supplied") passes |
| F5 | MEDIUM | FIXED | `src/farmbench/catalog/data/run-modes/modes.json` (`missing` observability level), `src/farmbench/engine/run-config.ts#FALLBACK_OBSERVABILITY` (`missing`) | `F5_observabilityMissing.ok=true` (`observability=missing`); `tests/unit/runner/observability-fidelity-contracts.test.ts` ("published fidelity knobs change the transform and missing is a valid level") passes |
| F6 | MEDIUM | FIXED | `src/farmbench/tools/registry/observe.ts` (`get_validity_status` returns `fairness.knobs` with evidence mapping; `get_observation` projects `runConfig`) | `probe-implementation-verification` `F6_validityKnobs` includes all 12 knob ids and `F6_observationRunConfig` is projected; new regression test in `tests/unit/tools/registry-inventory.test.ts` passes |
| F7 | MEDIUM | FIXED | `src/farmbench/runner/results.ts#loadRunResultRecords` catches `ENOENT` and returns `[]` | `F7_freshDirRecords=0`; new regression test in `tests/unit/runner/results.test.ts` passes |
| F8 | LOW | FIXED | `src/farmbench/validity/disclosure.ts#assertFairnessSettings` now has a live caller (`evaluateFairness`) and rejects empty pin hashes | `F8_assertFairnessSettings="rejected: fairness startStateHash is empty for model-a"`; no zero-caller helper remains |

### Regression tests

- `tests/unit/validity/validity-gates.test.ts` — empty/fabricated pins and catalog divergence fail V1.
- `tests/unit/validity/mandatory-gates-fail-closed.test.ts` — seed-set hash separated from season-seed commitment.
- `tests/unit/validity/stance-evidence.test.ts` — `fairnessBundleFromSeason` pins every field from manifests.
- `tests/unit/validity/release-verifiers.test.ts` — attempts manifest maps to fairness inputs and rejects tampering.
- `tests/unit/tools/registry-inventory.test.ts` — validity status and observation expose the fairness knobs/run config.
- `tests/unit/runner/results.test.ts` — fresh data dir loads as an empty board.
- `tests/unit/runner/observability-fidelity-contracts.test.ts` — `missing` resolves to a runnable observability level.
