# Stage 6 - Dry-run invoke

`src/farmbench/tools/dry-run.ts#invokeDryRun` (`dry-run.ts:27`).

## Preview payload

`DryRunPreview` (`dry-run.ts:12-24`): `dryRun: true`, `tool`, `code`, `data`, `stateChanged`, `previewDigest` (canonical hash of the preview state) and `previewChanges` (sorted top-level `FarmState` sections whose canonical hash differs).

## Fidelity

- A handler that returns a new state with changed nested values inside a section is detected, because the comparison hashes whole sections (`dry-run.ts:47-56`).
- A handler that returns an equal-content state reports `stateChanged: false` even if it allocated a new object - correct.
- The preview digest makes repeated previews comparable, as documented in `lat.md/tool-domains.md#Dry run`.

## Defect: `advance_one_day` preview is unfaithful (F1)

`dispatcher.ts:1305-1317` intercepts `advance_one_day` with `dry_run: true` before the handler and returns:

```
dryRun: true, tool: name, code: 'OK', data: { phase }, stateChanged: false, previewDigest: snapshotCached(session).stateHash, previewChanges: []
```

The real `advance_one_day` advances a full day through the phase cascade (`dispatcher.ts:1375-1421`, `registry/labor.ts:880-887`), including the Night tick and possible reflection. The preview therefore claims **no change** for an action that changes the clock, work orders, finances and weather. It also returns before `chargeSessionRound` (`dispatcher.ts:1605-1606`), so this preview is free while every other accepted dry run costs a round.

**Fix.** Either simulate the advance on a cloned run (call the phase cascade without committing, then report the diff), or reject `dry_run` for `advance_one_day` with `VALIDATION_ERROR` like other dispatcher-owned clock tools (`end_phase`/`end_day` are in the non-dry-run `clock` domain, so they are already rejected).

## What works

For every wrapper-handled tool the preview is a faithful, side-effect-free diff of the cloned state.
