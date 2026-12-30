# 5. Harness replacement

## What works

`src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` accepts only a
failed attempt with `failureClass === 'harness_error'`, requires an archived
attempt, refuses double replacement, refuses a replacement run id that already
exists, and clones the original `seed` onto the replacement. It marks the
original `replacedByRunId` and the new attempt `replacementOfRunId`.

Runtime probe of the manager path:

```
manager_replace_harness [
  { runId: "s2:m:1:1", seed: "1", status: "failed",
    failureClass: "harness_error", replacedBy: "replacement-he" },
  { runId: "replacement-he", seed: "1", status: "declared",
    replacementOf: "s2:m:1:1" }
]
```

## Fixed-seed 365-day season probe

Command:

```
bun src/farmbench/cli.ts season --provider scripted --seed 1 --runs 1 \
  --days 365 --season probe-365 --data-dir /tmp/fbprobe365 --allow-small-sample
```

Result: orchestration completed, a manifest was written, and the harness-failure
replacement path ran. The manifest at
`/tmp/fbprobe365/seasons/~probe-365/manifest.json` contains two attempts:

```
probe-365:scripted-model:1:1             outcome=agent_failure failureClass=harness_error seed=1
probe-365:scripted-model:1:1:replacement outcome=agent_failure failureClass=harness_error seed=1
```

The original seed (`1`) is preserved and the original attempt is retained beside
its replacement.

## What is broken

The same command printed:

```
Season report build failed; manifest: .../manifest.json:
Invalid run result record: /score/opening must NOT have additional properties;
/score/terminal ... /score/openingBases/holding ...
```

`buildSeasonReport` → `manifestsToResultRecords` → `createRunResultRecord` →
`validateRunResultRecord` rejects the engine's own breakdown because
`NavBreakdownSchema` in `src/farmbench/runner/results.ts:94` is missing
`fieldTileNavCents` and `npcCapacityAdjustmentCents` (emitted by
`src/farmbench/engine/scoring.ts:883-1104`). `assertReplacementEvidence` never
runs because the report build fails first.

## Status

- Evidence class: `runtime-probed` (`--seed 1`, fixed).
- Outcome: replacement logic works; retention validation on the report path is
  blocked by the schema defect (F1).
