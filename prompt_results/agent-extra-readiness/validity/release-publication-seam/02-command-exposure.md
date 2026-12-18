# Stage 2 - Command exposure

Lens: are the release commands registered and routed from a `--seed 1` run?

## What the docs promise

- `lat.md/scripts-and-tooling.md#Calibration and release`: "`runReleaseWorkflow`
  first requires a clean git revision and a readable `bun.lock`, then compares
  the current engine version with the `lastSuccessfulRelease` record ... It
  then runs `RELEASE_COMMANDS` in a fixed order - release-metadata, security,
  types, lint, helper-caller, architecture, catalog, calibration V8 export,
  `validity:gates --collect` over operator-supplied external evidence with
  `--baseline committed`, a `farmbench publish --evidence` publication gate,
  the `--nightly --require-minimums` gate, reference-year drift, golden tests,
  CLI help, then a smoke run."
- `lat.md/cli-and-operations.md#Command surface`: `publish` is an explicit dry
  run that emits no artifact.
- `lat.md/validity.md#Publication and validity`: `RELEASE_COMMANDS` runs
  validity gates before golden and stops on failure.

## What the code does

### Exposure is real

- `RELEASE_COMMANDS` is declared at `scripts/release.ts:118-191` and consumed
  by `runReleaseWorkflow` in its loop at `scripts/release.ts:291`.
- Live caller chain: `package.json` script `"release": "bun run
  scripts/release.ts"` -> `scripts/release.ts` `import.meta.main` block
  (`release.ts:550-573`) -> `runReleaseWorkflow` (`release.ts:565`) ->
  `RELEASE_COMMANDS` loop. `scripts/release-check.ts:9,84-99` also imports
  `RELEASE_COMMANDS` to assert validity-gates precedes golden and carries
  `--baseline`; `release-check` is part of the aggregate `check` script
  (`package.json:15`).
- The only `--seed 1` step is the smoke run (`release.ts:187-190`,
  `farmbench smoke --seed 1`). No season is run by the release workflow at all,
  so `RELEASE_COMMANDS` never exercises the season-report seam.

### The publish step cannot pass

`RELEASE_COMMANDS` contains (`release.ts:158-170`):

```
farmbench publish --evidence dist/validity-evidence.json --collect-harness
```

`runCli` routes `publish` to `evaluatePublicationGate` with the **strict**
profile unless `--profile default` is given (`src/farmbench/cli.ts:275-286`;
`profile = requestedProfile === 'default' ? 'default' : 'strict'`). The step
passes neither `--profile` nor any verifier input. Consequences, each traced:

1. **V10 always fails.** `evidenceFromInput` always adds
   `v10: { rankedAttemptCount: input.rankedAttemptCount ?? rankedAttemptCount ?? 0 }`
   (`publish-gate.ts:172-183`) and the V10 verifier is
   `verifyRankedAttemptCount: () => rankedAttemptCount ?? null`
   (`publish-gate.ts:87-90`), where `rankedAttemptCount` comes only from
   `--board` (`publish-gate.ts:186-191`). No board -> `0` attempts, no verifier ->
   `evaluateRankedSample` returns `pass:false` (`gates.ts:625-642`).
2. **V1 always fails.** `evaluateFairness` requires a recomputed seed-set hash
   (`gates.ts:741-747`), a committed rules hash (`gates.ts:770-776`) and a
   fairness recomputation from attempts (`gates.ts:788-818`). In the workflow,
   `--season-seed`, `--rules-hash` and `--attempts` are absent, so
   `production-verifiers.ts:98-111,123` return null/empty and V1 fails.
3. **V3 always fails.** Without `--archive-dir`, `verifyArchive` returns null for
   every archive (`production-verifiers.ts:140-145`; `gates.ts:887-904`).
4. **V11/V12 cannot exist yet.** Strict mode requires all thirteen ids
   (`gates.ts:340-361`). The publish step runs before the `nightly-gate` step,
   and no disclosure section is ever collected, so V11/V12 are absent and
   strict fails even if 1-3 were fixed.
5. **V8 always fails** (see Stage 6, finding C2), so the publication gate is
   unsatisfiable regardless.

The preceding `validity-gates --collect` step has the same verifier-input gap:
`runCollection` computes `publishable = report.publishable && verifiersSatisfied
&& performanceParity.pass` (`scripts/validity-gates.ts:686-687`) after building
the verifiers from the same argument-less `productionInputFromArgs`
(`:681-684`). V1 and V3 fail there too, so the workflow cannot even produce a
publishable collection artifact.

### The release stops even earlier

`RELEASE_COMMANDS` runs `calibration:report -- --evidence-out ...`
(`release.ts:129-139`) **without** `--report-only`.
`scripts/calibration-report.ts#runCalibrationReport` returns `1` whenever
`release.ok` is false (`calibration-report.ts:1442-1447`), and `buildCalibrationRelease`
sets `ok:false` while `calibrationAcceptanceGate` holds the registered blockers
open (`calibration.ts:1416-1485`). So the workflow stops at `calibration-report`
before any validity gate runs.

### `run --driver ai` cannot complete either

`runRunCommand` delegates `--driver ai` to `runSeasonCli` with `--days` but no
`--runs` and no `--allow-small-sample` (`src/farmbench/cli/commands/run.ts:226-254`).
`runSeasonCli` builds the report with `publication: true` unless
`--allow-small-sample` (`season/cli.ts:283-290`), and with the default one
attempt `buildLeaderboard` throws "Cannot publish a leaderboard with fewer than
5 ranked attempts per model" (`results.ts:1216-1223`). The season work is done
and then the command returns 1 with `season_report_failed`
(`season/cli.ts:291-311`).

## What works

- `RELEASE_COMMANDS` is genuinely exposed and ordered, and the ordering is
  machine-checked by `release-check`.
- `publish` is a real fail-closed gate, not a stub: it parses evidence, builds
  production verifiers and calls `validityReleaseReport`.

## What is broken or missing for an AI agent

- **H1**: the release publish step is unrunnable as committed (missing
  `--board`, `--season-seed`, `--attempts`, `--rules-hash`, `--archive-dir`;
  strict profile; V10-V12 absent).
- **H2**: the documented one-attempt AI entry point always fails after the
  simulation because it does not forward `--allow-small-sample` (or a run
  count) to the season CLI.
- **M7**: `calibration:report` exits 1 on the open blockers, so the release
  pipeline stops before validity.
- **L2**: if the workflow is blocked after a publishable collection,
  `writeReleaseJson` still writes `dist/release.json`, and the nightly gate
  runs after the publish step, so it cannot block that release's publication.

## How to fix

- `scripts/release.ts`: add `--board <season board>` (or `--season <id>` and let
  `publish` read the sealed board), `--season-seed $FARMBENCH_SEASON_SEED`,
  `--attempts <dataDir>/seasons/~<id>/manifest.json` and one `--archive-dir`
  per attempt to the `validity-publish` command; drop `--collect-harness` there
  and reuse the nightly artifact instead of running the harness twice.
- `scripts/release.ts`: pass `--profile default` to `farmbench publish` until
  V11/V12 evidence is part of the collection, or collect V11/V12 into
  `dist/validity-evidence.json` first.
- `src/farmbench/cli/commands/run.ts:230-247`: forward `--allow-small-sample`
  (and expose `--runs`) so a single-attempt AI run can write a report, or make
  the report builder not apply the publication minimum on the run path.
- `scripts/release.ts` / `scripts/calibration-report.ts`: either add
  `--report-only` in the release workflow (keeping the evidence export) or
  treat open acceptance blockers as a documented release condition instead of
  an unconditional exit 1.

## Live-caller chain (probe substitute)

`bun run release` -> `scripts/release.ts` main -> `runReleaseWorkflow`
(`release.ts:565`) -> loop `RELEASE_COMMANDS` (`release.ts:291`) ->
`calibration-report` (`release.ts:129-139`) -> `runCalibrationReport` ->
`buildCalibrationRelease` -> `calibrationAcceptanceGate` blocks ->
`return 1` (`calibration-report.ts:1443-1446`). The `validity-publish` step is
never reached, and would fail V10/V1/V3/V8 if it were.
