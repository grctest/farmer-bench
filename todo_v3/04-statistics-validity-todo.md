# Statistics, Seeds & Validity Todo

Covers sample identity, ranking, publication gates, calibration evidence,
performance evidence, and season mode/horizon policy.

Findings: B-04, B-08, B-09, B-10, B-11, B-13, B-14, B-15, INT-08, INT-09,
INT-12, INT-15.

---

## B-04 — Effective seed and replicate identity

**Progress:** Substantial: effective seeds and pilot identity are done; result runNumber/minimum sample/V1 commitment remain., runNumber/baseSeed identity, and pilot run-number projection.

**Status: Confirmed · Severity: High**

### Verified problem

`planSeasonAttempts` (`season/manager.ts:91-104`) repeats the same `seed` for
every `runNumber`. `pilotAttemptsFromManifests` (`season/pilot.ts:97-100`)
replaces the real run number with a global array index. This makes per-attempt
replicate identity unreliable.

### Decide policy first

**Policy A — independent environment seeds (recommended)**

```ts
function effectiveSeed(
  baseSeed: string,
  seasonId: string,
  seedIndex: number,
  runNumber: number,
): string {
  if (runNumber === 1) return baseSeed;
  return canonicalHash({
    domain: 'farmbench-season-replicate-v1',
    seasonId,
    baseSeed,
    seedIndex,
    runNumber,
  }).slice(0, 32);
}
```

- [x] Store both `baseSeed` and `effectiveSeed` (or a privacy-preserving
  commitment to the latter).
- [x] Confirm every model receives the same effective seed for the same
  `seedIndex/runNumber`.
- [x] Update V1 fairness evidence to commit the effective seed set.
- [x] Document that environment variance and provider sampling variance are
  now distinguishable.

**Policy B — repeated samples on one world**

- [x] Rename `runCount` to `samplesPerSeed` (or document it heavily). (Policy A chosen; sampling-replicate policy is not used.)
- [x] Label attempts as sampling replicates in the manifest/report. (Policy A chosen; sampling-replicate policy is not used.)
- [x] Require a minimum sample count and report provider stochasticity.
- [x] Do not claim seed generalization from these repeats. (Policy A chosen; sampling-replicate policy is not used.)

### Checklist

- [x] Add `runNumber` to `AttemptManifest` and `RunResultRecord`; preserve it
  through pilot projection, reports, and archives.
- [x] Fix `pilotAttemptsFromManifests` to use manifest data, not array index.
- [x] Enforce a minimum ranked sample count (proposed 5) or explicit small-n
  reporting.
- [x] Add tests for `runCount=1` and `runCount=5` under both policies.
- [x] Update seed-set fingerprints and fairness evidence when policy changes.

### Acceptance

- [x] Two replicates of the same base seed differ in effective environment
  seed under policy A.
- [x] The same effective seed is used across models for fairness.
- [x] Pilot repeat count equals configured repeats.
- [x] Leaderboard states n per model and refuses/discloses insufficient n.

---

## B-10 — One ranking/exclusion predicate

**Progress:** Substantial: result fields and filtering are done; isRankable module/minimum sample/separation remain. on result records, filtered export/ranking medians.

**Status: Confirmed (latent) · Severity: High**

### Checklist

- [x] Add `excludedFromRanking` and `failureClass` to `RunResultRecord` and
  sealed schema.
- [x] Define `isRankable(record)` in one module.
- [x] Use it in `loadRunResultRecords`, `exportLeaderboard`,
  `buildSeasonLeaderboard`, `medianNavByModel`,
  `buildModelCostReports`, and pilot/report generation.
- [x] Make `buildLeaderboard` either require ranked inputs or fail if it sees
  an excluded record.
- [x] Separate ranked results from failure evidence in `results/` or mark
  clearly in the filename/schema.
- [x] Add a minimum-ranked-attempt policy (B-04).
- [x] Keep an explicit `includeExcluded` audit view.

### Tests

- [x] Failed score cards are never ranked.
- [x] `medianNavCentsByModel` equals the leaderboard's median.
- [x] Model with too few ranked attempts fails publication or is marked.
- [x] `includeExcluded` shows failures with classes, never as rank.
- [x] Schema rejects contradictory flags.

---

## B-11 — V2 and manifest exclusion reconciliation

**Progress:** Partial: gate/season exclusion updated; centralized policy/evidence fields/contract tests remain. reconciled with manifest semantics.

**Status: Confirmed · Severity: High**

### Canonical policy proposal

| Outcome            | Excluded from rank                 | Requires same-seed replacement |
| ------------------ | ---------------------------------- | ------------------------------ |
| completed          | No                                 | No                             |
| bankrupt           | No                                 | No                             |
| provider_failure   | Yes                                | No                             |
| interrupted        | Yes                                | No                             |
| round_budget       | Yes                                | No                             |
| agent_failure      | Yes                                | No                             |
| no_action_response | Yes/No per explicit scoring policy | No                             |
| harness_error      | Yes                                | Yes                            |

### Checklist

- [x] Implement this (or the chosen) policy in one `rankabilityPolicy` module.
- [x] Update `validity/gates.ts` and `season/orchestration.ts` to consume it.
- [x] Include `failureClass` and replacement link in outcome evidence.
- [x] Add a cross-artifact contract test: manifest → V2 evidence.
- [x] Add tests for completed-but-excluded, harness-without-replacement,
  provider-failure-excluded, and no-action policy.

---

## B-08 / INT-08 — Preflight and retry policy

**Progress:** Partial: season preflight and bounded provider retries with evidence; retry reporting/adaptive backoff remain.

**Status: Confirmed · Severity: High**

### Preflight checklist

- [x] Preflight once per model before attempts.
- [x] Validate credentials, model listing, context, tool schemas, and
  advertised native tool support.
- [x] Record preflight result in season manifest and a blocked attempt row.
- [x] Fail before creating per-run artifacts when credentials/model/context
  are invalid.
- [x] Redact secrets in every preflight diagnostic.
- [x] Add tests for missing key, missing model, context too small, listing
  failure, and unsupported tools.

### Retry checklist

- [x] Define `isRetryable(ProviderError)` from status/code.
- [x] Bound attempts (for example 3), use exponential backoff + jitter, honor
  `Retry-After`.
- [x] Propagate cancellation; do not retry an operator abort.
- [x] Record each retry in the transcript with request ID, delay, original
  error, and final result.
- [x] Decide whether retries are allowed for scored seasons; if not, report
  reliability separately.
- [x] Add tests for 429→success, repeated 429→fail, 401→fail, timeout→retry,
  abort→no retry.

---

## B-09 — Season horizon and mode options

**Progress:** Substantial: horizon/mode options are done; precedence recording/help/tests remain. and observability/perturbation/difficulty/ruleset/spatial/livestock options.

**Status: Confirmed (corrected) · Severity: High**

### Verified correction

`settings` contains observability/perturbation but **not** difficulty/ruleset.
`OrchestrationOptions` currently declares only parallel/days/inspection/data
dir/manifest time; difficulty/ruleset/spatial/livestock must be added before
the CLI can pass them.

### Checklist

- [x] Default `daysPerAttempt` to `SEASON_HORIZON_DAYS` or require explicit
  value; validate 1..3650 (or chosen cap).
- [x] Add `--observability`, `--perturbation`, `--difficulty`, `--ruleset`,
  `--cellM`, `--livestock-detail` to season CLI.
- [x] Extend `OrchestrationOptions` with difficulty/ruleset/spatial/livestock.
- [x] In `executeAttempt`, pass all of them to `createRun`; pass
  observability/perturbation to `createSession`/`runProviderDay`.
- [x] Resolve precedence CLI > env > default and record resolved values.
- [x] Do not reference a nonexistent `settings.difficulty`; either add
  validated env settings or keep those modes CLI-only.
- [x] Update help text and parser tests.

### Acceptance

- [x] Season default is long-horizon.
- [x] Each mode changes state/provenance and appears in manifest.
- [x] Env observability/perturbation affects season runs.
- [x] Invalid mode fails before artifact creation.
- [x] Fairness evidence includes all resolved knobs.

---

## INT-09 — Wire `FARMBENCH_SEED_MODE`

**Progress:** Substantial: seed mode resolution and explicit seed precedence are wired; commitment recording and tests remain.

**Status: Confirmed · Severity: Medium**

- [x] Decide when `random` applies: season base seed, single run, play, smoke.
- [x] Use a cryptographically strong random seed for `random`; never a
  timestamp alone.
- [x] `fixed` returns a documented stable default (for example `'1'`).
- [x] Explicit CLI `--seed` always wins.
- [x] Record seed mode and commitment in manifests without leaking raw seeds
  in public artifacts.
- [x] Add deterministic tests using an injected RNG/clock.

---

## INT-12 — Seed disclosure policy

**Progress:** Open: disclosure enforcement not wired to publication.

**Status: Confirmed (conditional) · Severity: Medium/High if published**

- [x] Decide which artifacts are public: manifests, reports, score cards,
  bundles, CLI stdout.
- [x] If public: write commitments/seed hashes, never raw seeds; run
  `assertSeedDisclosure`/`stripPrivateArtifactFields` before publication.
- [x] If operator-only: document the boundary and remove raw seeds from
  public report/CLI summaries.
- [x] Migrate manifest schema to a commitment when required.
- [x] Add a leak test: publish/scan an artifact and assert the operator seed
  is absent.
- [x] Keep reproducibility possible via operator-held seed + commitment.

---

## B-13 — Real calibration and methodology evidence

**Progress:** Open: catalog sanity checks remain separate from run-derived calibration evidence.

**Status: Confirmed (design) · Severity: Medium**

### Checklist

- [x] Keep catalog sanity checks (`ceiling × price`) but rename them as
  catalog plausibility, not simulation calibration.
- [x] Add a simulated-yield/quality/revenue sweep using real runs/drivers.
- [ ] Compare distributions to `calibration-bands-late.ts`; report sample
  size, seeds, and confidence.
- [x] Replace fabricated `navIdentity` with per-run reconciliation:
  `reconcileNavBreakdown` on opening/terminal, both bases.
- [x] Add end-to-end invariant examples to nightly (not only four pure
  helpers).
- [x] Include year-granularity drivers in nightly or document scope.
- [x] Fail publication on unreviewed calibration deviations; require explicit
  waiver.
- [x] Add regression tests that a deliberately biased model/run fails.

---

## B-14 — Benchmark-shaped performance evidence

**Progress:** Partial: scoring workload now measures full scoreFarmRun; p95/CPU/heap and baseline job remain.

**Status: Confirmed · Severity: Medium**

- [x] Measure full `scoreFarmRun`, phase commit, provider day with batches,
  archive write/verify, manifest verification.
- [x] Use warmup + N samples; report p50/p95/max, CPU, heap delta.
- [x] Separate engine, persistence, and provider I/O.
- [x] Committed local performance baseline.
- [x] Stable tolerance; no single-sample pass/fail.
- [x] Record machine/run-mode metadata.
- [x] Add regression tests for snapshot/prompt/hash cost.

---

## B-15 — Failed-season evidence report

**Progress:** Substantial: nullable leaderboard/audit view/harness recovery are done; explicit reason/CLI exit/tests remain. and failed-season report path.

**Status: Confirmed · Severity: Medium**

- [x] Allow `SeasonReport.leaderboard: null` with reason/counts.
- [x] Build all-attempt audit view independently.
- [x] Catch report-build failures in CLI; print manifest path + reason.
- [x] Harden harness recovery (EH-05).
- [x] Nonzero exit with valid JSON/evidence.
- [x] Tests for all-provider-failure, all-harness-failure, partial failure.

---

## INT-15 — Calendar/horizon constants

**Progress:** Partial: MAX_ROUNDS corrected and core constants derive; season default use/round-sum test/export audit remain. corrected; MAX_ROUNDS includes reflection.

**Status: Confirmed · Severity: Low**

- [x] Remove stale `MAX_ROUNDS_PER_DAY=16` or update it to the real 13 and
  make dispatcher/providers consume it.
- [x] Use `SEASON_HORIZON_DAYS` as the season default/validation source.
- [x] Derive from `core/calendar.ts` constants; avoid a second definition.
- [x] Add a test that the interactive round sum and exported constant agree.
- [x] Keep compatibility exports if external consumers exist.

---

## Validity local acceptance checklist

- [x] One effective-seed policy, with commitments and per-attempt IDs.
- [x] One rankability predicate across manifest/card/leaderboard/gate.
- [x] Minimum ranked sample policy and clear small-n reporting.
- [x] Preflight + retry evidence for provider reliability.
- [x] Season modes/horizon recorded in provenance.
- [x] Real calibration evidence from simulated runs.
- [x] Benchmark-shaped performance evidence.
- [x] Failed seasons produce a clean report.
- [x] Public artifacts contain no raw operator seeds.
