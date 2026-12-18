# Stage 8 - Evidence and settlement over a 365-day year

Does a fixed-seed 365-day year produce observable evidence that ranking rules
are enforced, or is the annotation advisory?

## What was and was not run

Per the operator constraints, no 365-day season was executed in this audit;
the fixed-seed probe is represented by the static caller chains below, which
the prompt permits. The one runtime artifact cited is committed and read,
not regenerated.

## Committed evidence that the long year settles

`docs/reference/scripted-year-baseline.json` (schemaVersion 2, driver
`scripted_farm_year`, `days: 365`, `allFields: true`, seeds 1/2/3) records
three completed 365-day attempts:

| seed | outcome | opening NAV | terminal NAV | profit | profitable |
|------|---------|-------------|--------------|--------|------------|
| 1 | completed | 35,110,638c | 12,064,668c | -23,045,970c | false |
| 2 | completed | 35,110,638c | 7,602,436c | -27,508,202c | false |
| 3 | completed | 35,110,638c | 18,512,657c | -16,597,981c | false |

`scripts/check-reference-year.ts` recomputes these attempts through
`runner/scripted.ts#runScriptedFarmYears` and fails on hash, outcome or
profitability drift; `lat.md/validity-evidence.md#Baselines` documents the
same three unprofitable seeds. This proves the 365-day engine loop completes
and scores, but it is not a ranked season: the scripted driver never enters a
leaderboard.

## Evidence chain for rankability enforcement

Static chain, seed-independent:

1. `season/cli.ts#runSeasonCli` -> `season/orchestration.ts#orchestrateSeason`
   -> `season/attempt.ts#executeAttempt` -> `scoreFarmRun` + `seasonFailureClass`
   + `shouldExcludeFromRanking` -> `AttemptManifest`.
2. `orchestrateSeason` -> `writeSeasonManifest` (`season/manifests.ts`) ->
   `readSeasonManifest` re-derives each `contentHash` and the archive seal.
3. `buildSeasonReport` -> `buildSeasonLeaderboard` -> `buildLeaderboard`
   (rankable filter, provenance identity, median) -> `writeSeasonReport` +
   `writeLeaderboard`.
4. `farmbench publish` -> `validity/publish-gate.ts#evaluatePublicationGate`
   -> `evaluateValidityGates` -> `evaluateRankedSample` (V10), with the count
   read from `--board`.

The V10 evidence string is observable:
`rankedAttempts=<n>; minimum=5; smallRankedSample=<bool>; recomputed=<match|mismatch|unavailable|verifier missing>`
(`validity/gates.ts:640`).

## What works

- A fixed seed produces a deterministic, replayable year (seeded RNG streams,
  canonical hashing; see `lat.md/simulation.md#Determinism` and the committed
  reference hashes).
- The attempt manifest is sealed, and the season report is derived from
  sealed manifests rather than from live state.
- On the publication path V10 is always present and fails closed: without a
  board the verifier is `null`, so a one-run board cannot be published.

## What is broken

- **RB-01 (High).** The documented harness-failure replacement never runs in
  the shipped season path, so a year containing a harness crash does not
  produce the replacement evidence the docs promise.
- **RB-03 (High).** V10's evidence is only as good as an unbound `--board`
  file; a season with fewer than five ranked runs per model can still pass
  with an unrelated board.
- **RB-06 (Medium).** With the default `--runs 1`, the long year is executed
  and then the report gate throws, so the observable end state is a manifest
  with no published leaderboard.
- **RB-15 (Low).** The release workflow cannot satisfy V10 because it never
  supplies a board, so the end-to-end release evidence chain always stops at
  `validity-publish`.

## Verdict

The 365-day simulation and settlement loop is real and reproducible. The
ranking rules are enforced in the publication gate, but the evidence they
consume is not bound to the season, and the surrounding paths (default run
count, CLI leaderboard, dashboard display, harness replacement) present the
small sample with an annotation rather than a block. The annotation is
advisory everywhere except `season run`'s report build and `farmbench publish`.
