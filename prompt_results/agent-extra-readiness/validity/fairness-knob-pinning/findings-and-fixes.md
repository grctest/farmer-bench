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

