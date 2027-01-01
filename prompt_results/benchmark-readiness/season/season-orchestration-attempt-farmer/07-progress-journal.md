# 7. Progress journal

## Contract
`started` and terminal events are appended with a durable write; a missing journal reads empty, but malformed or wrong-season lines fail closed (`lat.md/season-workflows.md#Progress and resume`).

## Evidence
- Code: `src/farmbench/season/progress.ts#appendSeasonProgress` opens with mode `0o600`, writes one JSONL line and calls `handle.sync()`.
- Code: `#readSeasonProgress` throws `SyntaxError` on bad JSON and `TypeError` on wrong shape/season.
- Probe: `progress.malformed: threw: Invalid season progress JSON at line 1`.
- Probe: `season1.progress: ["started","started","completed","completed"]` (terminal events carry the manifest).

## What works
- Malformed/wrong-season lines fail closed.
- Terminal events carry the full manifest so resume can recover without re-running.

## Gaps
- In `orchestrateSeason#recordProgress`, journal write failures are caught and collected into `progressErrors` telemetry instead of failing the season. A crash-safe resume contract cannot rely on an advisory journal: a failed write silently loses the transition and the next resume re-runs the attempt.
- The journal path (`seasons/~<seasonId>/progress.jsonl`) is not integrity-sealed; per-event manifests are re-hashed on read, which mitigates tamper.

## Fix
- Make progress persistence fail-closed in `orchestration.ts#recordProgress`: throw (or abort the season with a nonzero result) when a terminal event cannot be durably appended, and keep `progressErrors` only for optional telemetry.

