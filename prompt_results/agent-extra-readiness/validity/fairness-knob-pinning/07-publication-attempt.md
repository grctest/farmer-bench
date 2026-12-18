# Stage 7 - Publication attempt

Docs read: `README.md` (Scoring), `lat.md/validity.md#Publication and validity`, `lat.md/cli-and-operations.md#Command surface`, `lat.md/scoring.md#Rankability and validity gates`.

## Contract

The benchmark claims that "only attempts with clean outcomes and passing evidence can rank" (`README.md`). `farmbench validity`/`farmbench publish` are the public surface for that decision, defaulting to the strict profile (`src/farmbench/cli.ts` lines 47-48, 275-280).

## Trace: what happens when the fairness evidence is incomplete

1. `src/farmbench/cli.ts#runCli` -> `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`.
2. `evaluatePublicationGate` builds the report with `validityReleaseReport`, checks `productionVerifiersSatisfied`, `validityEvidenceComplete` and the strict profile, and returns `allowed: false` whenever V1 (or any other gate) fails.
3. `runCli` writes `publish refused: gates failed: V1,...` and exits 2. The JSON decision is printed with per-gate evidence strings.
4. If everything passed, `publish` still writes no artifact: it prints `{ emitted: false, note: 'publication approved; no artifact emitted by this dry-run CLI' }` (`src/farmbench/cli.ts` lines 294-305).

So at the `publish` surface, incomplete fairness evidence is withheld - but the command is only a dry run.

## Trace: what actually writes a leaderboard

- `src/farmbench/season/cli.ts#runSeasonCli` builds the report, calls `src/farmbench/season/reports.ts#writeSeasonReport`, then calls `writeLeaderboard(dataDir, report.leaderboard, options.seasonId)` (line 319). No validity report is built or consulted.
- `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard` reads the sealed season manifest, builds the leaderboard and calls `writeLeaderboard` (line 67); on a missing artifact it calls `src/farmbench/runner/results.ts#exportLeaderboard`, which also calls `writeLeaderboard`.
- `src/farmbench/runner/results.ts#writeLeaderboard` validates the leaderboard schema and seed hygiene (`assertPublicArtifactDisclosesNoSeed`) only. It has no validity input and no gate.
- `src/farmbench/season/reports.ts#writeSeasonReport` can assert a validity report (`assertPublishableValidity`), but only when the caller supplies one; the season CLI supplies none.

`evaluatePublicationGate` has exactly one caller in the tree: the CLI branch above. Nothing in the season/report/leaderboard write path calls it.

## Assessment

What works:
- The `publish` command refuses incomplete evidence, and the strict profile enforces the presence of all 13 gates among passing results.
- V10 blocks one-run boards when a board is supplied.
- Leaderboard writes still enforce schema validity and seed hygiene.

What is broken:
- **The fairness gate cannot withhold a real publication** (F-01). A season can finish with mixed or missing fairness evidence and its leaderboard is still written by `farmbench season` and `farmbench leaderboard`.
- **Even complete evidence is refused** (F-05): V8 can never pass because three official bands are held open by `src/farmbench/validity/calibration.ts#CALIBRATION_ACCEPTANCE_BLOCKERS`, and `evaluateCalibration` requires every band exactly once. `tests/unit/validity/release-verifiers.test.ts` lines 144-151 asserts `publishable: false` for full evidence.
- **V12 cannot be produced** (F-06) while strict requires it, so the strict publication path is unreachable without hand-written disclosure evidence.

## Fix direction

1. `src/farmbench/season/cli.ts#runSeasonCli`: call `evaluatePublicationGate` with the manifest, board and operator seed before writing the report/leaderboard; attach the `ValidityReleaseReport` to the report.
2. `src/farmbench/runner/results.ts#writeLeaderboard`: require an explicit `allowed` publication decision (new parameter or branded token) instead of writing unconditionally.
3. `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard`: refuse to write when the gate is red; keep a read-only print path.
4. Resolve F-05 by making blocked calibration bands a distinct disposition (or an explicit accept-review waiver) so a fully pinned fairness run can actually be published.
