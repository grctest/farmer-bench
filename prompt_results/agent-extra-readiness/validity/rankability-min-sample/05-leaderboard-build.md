# Stage 5 — Leaderboard build

## Intent

`lat.md/runner-internals.md#Results and provenance` names `buildLeaderboard` and `buildRunReport`; `lat.md/cli-and-operations.md#Replay and reporting` says season reports rank rankable manifests. `lat.md/scoring.md#Rankability and validity gates` says dual NAV bases must not disagree.

## Call graph

```
CLI runLeaderboard (cli/commands/leaderboard.ts:16)
  ├─ readSeasonManifest(..., allowUnsealed:false) → buildSeasonLeaderboard (reports.ts:102)
  │    └─ filter isRankable (:120) → manifestsToResultRecords → buildLeaderboard (:126)
  └─ exportLeaderboard (results.ts:1187)
       └─ loadRunResultRecords → filter isRankable (:1192) → buildLeaderboard (:1197)
buildLeaderboard (results.ts:943)
  ├─ validateRunResultRecord (per record)
  ├─ if any !isRankable → THROW (:956)
  ├─ group by provider+model, dedupe runIds
  ├─ rankedTerminalNav(basis) + medianTerminalNavCents
  ├─ isSmallRankedSample(runs.length) → smallSample annotation (:1039-1040)
  └─ validateLeaderboard → writeLeaderboard (assertPublicArtifactDisclosesNoSeed)
season/orchestration.ts#medianNavByModel:575 uses isRankable for season medians.
```

## Probe evidence

P-C confirms the filter/throw behavior. P-D confirms entries are built and ranked for every sample size 1–5 (`rank: 1` in each case). P-H confirms `exportLeaderboard` and the CLI write and print a 1-run board.

## What works

- Only rankable records reach a ranked board through both production entry points.
- Failed attempts remain in storage, cost reports, and `allAttemptsLeaderboard` for audit.
- NAV basis is pinned (`holding`/`forced`) and `validateLeaderboard` enforces ordering, ties, medians, profit reconciliation, and seed-free artifacts.
- A fully failed season yields no ranked board and a failing CLI exit.

## What is broken

`buildLeaderboard` is a guard, not a filter (`F6`); the exclusion guarantee lives in its callers. More importantly, the board builder attaches `smallSample`/`minimumRankedSamples` as metadata but still emits a fully ranked, publishable artifact (`F1`). The annotation is schema-optional (`results.ts:325-326`) and is never consumed by any validator, gate, or command to change the decision.

## Fix

Add a hard publication gate at `buildLeaderboard`/`exportLeaderboard` (e.g. `options.allowSmallSample` required when `isSmallRankedSample(runCount)`), keep the annotation for the audit board, and add a V10 gate in `validity/gates.ts`. Make `buildLeaderboard`'s filtering contract explicit as in stage 3.
