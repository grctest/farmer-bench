# 06 — Gate call check

## Question

Does the report or release path actually call the validity release report, or
bypass it?

## Live callers of `validityReleaseReport` (source-verified)

| Caller | Chain to the public surface |
|---|---|
| [src/farmbench/season/cli.ts:323](/workspace/farmer-bench/src/farmbench/season/cli.ts:323) | `farmbench season` → `runSeasonCli` → `collectSeasonEvidence` + `createProductionVerifiers` → `validityReleaseReport` |
| [src/farmbench/validity/publish-gate.ts:128](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:128) | `farmbench publish` / `farmbench validity` → `cli.ts:293` → `evaluatePublicationGate` → `validityReleaseReport` |
| [scripts/validity-gates.ts:706](/workspace/farmer-bench/scripts/validity-gates.ts:706) | `bun run validity:gates --collect` → `runCollection` → `validityReleaseReport` |
| [scripts/validity-gates.ts:149](/workspace/farmer-bench/scripts/validity-gates.ts:149), `:410` | `validity:gates --self-check` → `validityReleaseReport` |
| [src/farmbench/validity/evidence.ts:435](/workspace/farmer-bench/src/farmbench/validity/evidence.ts:435) | `validityEvidenceComplete` (used by the publish gate) |

So the earlier suspicion "reports never call `validityReleaseReport`" does not
hold for the current tree: the call lives in the season CLI (not in
`reports.ts`) and in both release/publish paths. It is not a dead helper.

## What the live calls actually enforce

- **Season path** ([src/farmbench/season/cli.ts:317](/workspace/farmer-bench/src/farmbench/season/cli.ts:317)):
  `createProductionVerifiers({ seasonSeed, archiveDirectories })` — no
  `attempts`, no `collectHarnessEvidence`. The report therefore fails V1
  (fairness recomputation from empty attempts), V11 (nightly null) and V13
  (executedCoverage null), and all external evidence gates (V2/V4/V5/V8/V9/
  V10/V12) require `--validity-evidence`. `release.publishable` is false in the
  default case; the CLI prints the failing ids and refuses the leaderboard
  write (`season/cli.ts:382`).
- **Publish path** (`evaluatePublicationGate`) supplies an independent V10
  count from `--board`/`--attempts` and refuses on null verifier results.
  Probe `probes/probe-publish-minimal.summary.json` (evidence carrying only a
  four-seed dominance sweep) → exit 1, `allowed: false`, `reason: gates failed:
  V1,V2,V3,V4,V5,V6,V8,V9,V13,V10,V11`, with V7 passing
  (`seeds=4 ... recomputed=match`).

## Paths that bypass the gate

- `farmbench leaderboard <season-id>`
  ([src/farmbench/cli/commands/leaderboard.ts:48](/workspace/farmer-bench/src/farmbench/cli/commands/leaderboard.ts:48))
  never imports or calls the validity gates; it writes the board via
  `writeLeaderboard` after an advisory `warnSmallBoard` only.
- `farmbench season --allow-small-sample` skips the `validityReleaseReport`
  branch entirely (`season/cli.ts:296`) and still writes the leaderboard.
- `writeSeasonReport`'s own gate branch is unused on the live season path
  (stage 05).

## Fixes

- Route `farmbench leaderboard` through `evaluatePublicationGate` (or make its
  write conditional on an existing publishable validity report).
- Remove/replace the `--allow-small-sample` bypass or mark the resulting board
  `unverified` and keep it out of the official season board.
- Thread `attempts` and `collectHarnessEvidence` into the season CLI's
  production verifier so V1/V11/V13 are not permanently null on that path.

## Status

- Evidence class: `source-verified` + `runtime-probed` (publish CLI)
- Outcome: the report/release paths do call `validityReleaseReport`; two
  adjacent publication paths bypass it

