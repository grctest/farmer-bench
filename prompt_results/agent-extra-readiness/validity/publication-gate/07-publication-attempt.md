# 07 — Publication attempt

## Question

Try to publish with a missing verifier through the public tool surface; is the artifact actually withheld?

## Public surface used

- CLI: `bun run farmbench publish --evidence <file> [--profile strict|default] [--season-seed] [--archive-dir] [--board] [--attempts] [--collect-harness]` ([cli.ts:293](/workspace/farmer-bench/src/farmbench/cli.ts:293)).
- Dispatcher tool surface: `get_validity_status` (read-only orientation). There is no agent tool that invokes the gate or emits a publication artifact.

## Attempt with missing verifiers

```
$ FARMBENCH_DATA_DIR=/tmp/pubgate/data bun run farmbench publish \
    --evidence /tmp/pubgate/evidence.json --profile default
publish refused: gates failed: V1,V3,V5,V8,V13,V10,V11
$ echo $?
1
```

`allowed` was `false`, `evidenceComplete` was `false`, and `verifierResults` showed the nulls (`seasonSeedCommitment: null`, `archiveRoots: {}`, `executedCoverage: null`, `nightly: null`, `fairness: null`). The same result occurred with `--profile strict` via `farmbench validity`.

## Is an artifact actually withheld?

- The CLI is explicitly a dry-run: even when `allowed` is true it prints `{ emitted: false, note: 'publication approved; no artifact emitted by this dry-run CLI' }` ([cli.ts:319](/workspace/farmer-bench/src/farmbench/cli.ts:319)). There is no publication artifact to withhold in this command; the "artifact" is the exit code and JSON decision, and that is withheld on failure (exit 1).
- The real leaderboard artifact is withheld by the season command: when `release.publishable` is false it writes `validity.json`, prints "leaderboard not published", and returns 1 before `writeLeaderboardStrict` ([season/cli.ts:384](/workspace/farmer-bench/src/farmbench/season/cli.ts:384)).
- `scripts/release.ts` likewise refuses to write `dist/release.json` unless the collection is publishable ([release.ts:471](/workspace/farmer-bench/scripts/release.ts:471)).

## Release loop blocker (runtime-probed)

The very first validity-related release step cannot run:

```
$ bun run calibration:report -- --report-only --evidence-out dist/calibration-evidence.json
error: --report-only is for console inspection and cannot write --evidence-out evidence
```

`scripts/release.ts` builds exactly that command ([release.ts:128](/workspace/farmer-bench/scripts/release.ts:128)) while `scripts/calibration-report.ts` throws on it ([calibration-report.ts:1498](/workspace/farmer-bench/scripts/calibration-report.ts:1498)). So `bun run release` fails before the `validity-gates` step is reached.

## Fixes

- Drop `--report-only` from the `calibration-report` step in `RELEASE_COMMANDS` so the V8 artifact is written with its red verdict (as the comment intends).
- Either add an `--emit` mode to `farmbench publish` or rename the command so "publish" does not read as a real artifact writer.
- Make missing-verifier reasons per gate explicit in the CLI output (`V3: archive verifier absent`, etc.) rather than only the id list.

## Status

- Evidence class: `runtime-probed` (CLI exit 1; calibration step error) + `source-verified` (leaderboard/release withholding)
- Outcome: publication decision withheld; release pipeline blocked before the gate

