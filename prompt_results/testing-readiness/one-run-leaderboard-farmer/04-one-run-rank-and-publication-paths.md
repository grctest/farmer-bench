# One-run rank and the publication paths

## Scope

A one-attempt board must not publish a rank. This file traces every path that can emit a leaderboard or a publication decision, with the observed rejection codes, state changes and score effects.

## Path inventory

| # | Entry point | Gate / check | One-run outcome |
|---|---|---|---|
| 1 | `farmbench publish --evidence <json> [--board] [--attempts]` | `evaluatePublicationGate` default profile `strict` (`src/farmbench/cli.ts:276-341`) | refused, exit 1, `publish refused: gates failed: …V10…` |
| 2 | `farmbench validity …` | same, strict default | refused, exit 1, `validity blocked: …` |
| 3 | `bun run validity:gates -- --collect/--self-check` | `scripts/validity-gates.ts:410-440, 700-730` | `publishable:false` / exit 1; `--self-check` reports `releasePublishable` separately |
| 4 | `farmbench season` | `season/cli.ts:290-378` | `buildSeasonReport(..., {publication:true})` throws `RangeError`; report written, leaderboard not published, exit 1 |
| 5 | `farmbench leaderboard <season>` | `cli/commands/leaderboard.ts:18-83` | **warns only, writes `leaderboard.json` with `rank:1`, exit 0** (finding F2) |
| 6 | library `buildLeaderboard(records, {publication:true})` | `results.ts:1265-1280` | throws `RangeError: Cannot publish a leaderboard with fewer than 5 ranked attempts per model` |
| 7 | library `buildLeaderboard` default | `results.ts:1330-1332` | assigns `rank` and tags `smallSample:true, minimumRankedSamples:5` (disclosure, not publication) |

## Path 1-3: gate evaluation

`evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:86-262`) calls `validityReleaseReport(evidence, verifiers)`, then rejects unless `report.publishable && verifiersSatisfied && evidenceComplete && !strictProfileFailed && !catalogProvenanceFailed && !operatorEvidenceFailed && !rerunFailed && !baselineFailed`. `reason` names the failing gate ids in order (`gates failed: V1,V2,V3,V4,V5,V6,V7,V8,V9,V13,V10,V11` for an empty evidence file plus a one-run board).

Runtime probe (`evaluatePublicationGate(['--evidence', '{}', '--board', oneRunBoard])`):

- `allowed: false`
- `rankedAttemptCount: 1`
- V10 result: `pass:false`, `evidence: "rankedAttempts=0; minimum=5; smallRankedSample=true; recomputed=mismatch"`
- `evidenceComplete: false`

With a five-run board and a matching `v10.rankedAttemptCount:5` in evidence, V10 `pass:true`; the remaining mandatory gates still fail closed.

## Path 4: season publication

`season/cli.ts:290-350` assembles evidence and computes `validityReleaseReport`. If `--allow-small-sample` is not set, it builds the report with `{ publication: true }`, so `buildLeaderboard` throws `RangeError`. The catch block writes `kind: 'season_report_failed'` with `reason` and returns 1; no leaderboard file is written. If the evidence release is not publishable, the report is written for audit, `validity.json` is written, and the path returns 1 with `Season publication blocked by validity gates (...)`. Only a publishable, ≥5-attempt season reaches `writeLeaderboardStrict`.

## Path 5: `farmbench leaderboard` (divergence)

`src/farmbench/cli/commands/leaderboard.ts`:

- `warnSmallBoard` (`:18-44`) computes `Math.min(...counts)` over `entry.runCount ?? entry.usage?.runCount` and calls `reportError(...)`; it returns `true`, but the caller ignores the return value at `:66` and `:74`.
- On the sealed-manifest path (`:65-69`) it calls `buildSeasonLeaderboard(manifest.attempts)` **without** `{ publication: true }`, then `await writeLeaderboard(...)`, then `return 0`.
- Only the fallback path (`:73-76`) goes through `exportLeaderboard`, which does pass `publication: true` (`src/farmbench/runner/results.ts:1475-1495`).

The committed contract test `tests/unit/zz-todo-v3-contracts.test.ts:835-841` asserts this warning-plus-exit-0 behaviour for a one-attempt season. Observed state change: `leaderboard.json` is written under the season directory, carrying `rank: 1`, `runCount: 1`, `smallSample: true`, `minimumRankedSamples: 5`. The stderr line is `rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)`. Rejection code: none (warning only). See F2.

## Agent-facing surface

No registered provider-visible tool exposes leaderboard publication (the live registry has 533 provider-visible tools, none named for leaderboard/publish; `src/farmbench/tools/registry/*` contains none). Publication is CLI/script-only, so a farming agent cannot self-publish a one-run rank through a tool call.

## Score effects

None of the publication paths mutate farm state or recompute NAV. They read sealed manifests and score cards; the only disk effects are `leaderboard.json`, `report.json` and `validity.json` writes. The one-run board's reported `medianTerminalNavCents` is unchanged by the sample gate — the gate decides emission, not the mark.

## Rejection codes observed

- `publish refused: gates failed: V1,V2,V3,V4,V5,V6,V7,V8,V9,V13,V10,V11` (CLI exit 1)
- `validity blocked: …` (CLI exit 1)
- `RangeError: Cannot publish a leaderboard with fewer than 5 ranked attempts per model`
- `TypeError: board entry runCount disagrees with its runs array`
- `TypeError: board entry is missing a positive integer runCount`
- Warning only: `rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)` (exit 0)
