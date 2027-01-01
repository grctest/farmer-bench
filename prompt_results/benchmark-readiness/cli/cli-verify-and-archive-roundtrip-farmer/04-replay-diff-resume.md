# 4. Replay diff/resume

## Contract
`runReplayDiff` diffs two frames; `runReplayResume` picks the newest snapshot at or before `--until-day`, resumes from the previous frame, compares hashes and honours `--strict` (`lat.md/cli-commands.md#Replay, timeline, and diff`).

## Evidence
- Code: `src/farmbench/cli/commands/replay.ts#runReplayDiff` converts ticks to non-negative integers, seeks both frames, emits a `FrameDiff` plus rendered view from `formatFrameDiff`.
- Code: `runReplayResume` requires a positive `--until-day`, picks the newest snapshot ≤ target day, resumes from the frame before it, compares domain-prefixed canonical hashes, and exits 1 on a strict mismatch.
- Code: `src/farmbench/cli.ts` rejects `--strict` without `--resume` (exit 2), `--until-day` without `--resume` (exit 2), and `--frames` combined with `--resume` (exit 2).
- Command: `replay /tmp/fb-cli/run --strict` → exit 2, `replay --strict requires --resume`.

## What works
- Argument-shape validation and the resume/strict semantics are implemented as documented.
- `--resume` on a run with a single snapshot exits 2 rather than comparing a frame with itself.

## Gaps
- `--diff` and a successful `--resume --strict` were not executed on the fixture (the fixture has one snapshot and no prior frame); code paths were traced.
- `--resume` does not have an explicit test here for the strict mismatch exit 1.

## Fix
- None; add a CLI test that builds a two-snapshot run and asserts strict equality/mismatch.

