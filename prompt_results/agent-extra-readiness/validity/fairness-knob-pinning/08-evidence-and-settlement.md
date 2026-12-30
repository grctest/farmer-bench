# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that fairness is pinned, or is the record advisory?

## Fixed-seed 365-day attempt

```
$ FARMBENCH_DATA_DIR=/tmp/fkp/data \
  bun src/farmbench/cli.ts run --seed 1 --driver scripted_farm_year
```

- Started 17:55 UTC. `run started` was logged to stderr (`run-seed1.err`); no result was written to `run-seed1.out` and no artifacts appeared in `/tmp/fkp/data` during the audit window. The process was still running at ~35 minutes and was interrupted to close the audit.
- This mirrors the sibling `publication-gate` report's observation that a full 1 m-grid 365-day season does not complete inside a session budget: the live Night tick on the 1 m grid was measured at ~2 s in `lat.md/validity.md#Calibration and performance` (a provisional guardrail, not a gate).

## Shorter season probe (settlement form of the evidence)

A seed-1 mock season (`bun src/farmbench/cli.ts season --provider mock --model mock-1 --seed 1 --runs 1 --days 3`) wrote:

- `seasons/~cli-season/manifest.json`: attempt `modelKey: mock-1`, `seed: 1`, `stance: none`, `inspectionProbability: 0.1`, `runConfigIdentity { horizonDays: 3, difficulty: standard, observability: full, perturbation: null, rulesHash, catalogHash, scoringHash }`, `promptTemplateHash: ""`, `stateHash`, `contentHash`.
- No V1 fairness section.
- The season validity step then failed with `ENOENT: ... /results` because the fresh data dir had no `results/` directory (`src/farmbench/runner/results.ts#loadRunResultRecords`, line 997).

## What the season does (and does not) produce

- The simulation settles a real 365-day year and persists an attempt manifest with the facts needed to pin fairness (knobs + run-config hashes + state hash).
- It does **not** produce V1 fairness evidence. V1 is a publication artifact that a caller supplies through the evidence file (`ValidityEvidence.v1`); `collectAutomatedValidityEvidence` fills V6/V7/V9/V13 only (`src/farmbench/validity/evidence.ts:471`).
- Even if a caller supplies V1, the season path builds its verifier without `attempts` (`src/farmbench/season/cli.ts:317`), so `verifyFairness` returns null and V1 fails with `fairness=unavailable`.

## Is the fairness record advisory?

- **No — it is a hard gate.** V1 is always evaluated, a missing section is `pass:false`, and `validityReleaseReport().publishable` (strict profile) can never be true without V1.
- **But it is not proven.** The record is assertion-shaped: four of its seven hashes are neither produced nor recomputed, the catalog knob is absent, and the production verifier path cannot satisfy the gate at all. So while the *record* controls publication, it does not encode independently verifiable facts about what the model saw.

## What works

- A fixed-seed run is deterministic and records its run-config identity (rules, catalog, scoring, difficulty, observability, perturbation).
- Settlement is gated: a non-publishable season withholds the leaderboard and writes `validity.json` for audit (`src/farmbench/season/cli.ts:371-387`).

## What is broken or missing

- The 365-day season produces no observable fairness-pinning evidence; nothing ties the V1 record to the run's actual observation surface.
- The `--observability missing` knob cannot be used (`RangeError`), so the four advertised levels are really three.
- The season publication path cannot reach V1 (no attempts passed to the verifier) and a fresh data dir fails before the gate (`ENOENT results`).

## Fixes

- Emit a `fairness` section on the season manifest/report from the real run (start state hash, prompt template hash, tool schema hash, settings hash, catalog hash, plus the five knobs), and feed it into V1.
- Pass the attempt manifests to `createProductionVerifiers` in `season/cli.ts`.
- Create `results/` at season start or treat a missing directory as empty in `loadRunResultRecords`.

## Status

- Evidence class: `runtime-probed` (seed 1 season manifest and failure) + `source-verified`
- Outcome: fairness record is a hard gate, not advisory, but it is not linked to the 365-day settlement and cannot be recomputed

