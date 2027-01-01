# Stage 7 — Human play loop

## Documented contract

`lat.md/operator-dashboard.md#Human sessions and autonomy` says human play reuses the same session/dispatcher/clock/scoring/managed-run path; `PlaySession` / `runPlayCommand` allow a turn loop and preserve run state across save/resume without exposing RNG internals (`redactSeeds`, `isRngSeedKey`); `CreateSessionRequestSchema` accepts only `mode: 'manual'`.

## What works

- `src/farmbench/runner/play.ts` defines `PlaySession` and `runPlayCommand` (re-exported/reached via `src/farmbench/cli/commands/play.ts#runPlayCommand`), with `createPlaySession` and `runPlayBatch`/`applyPlayCalls` helpers over the shared dispatcher; play uses the same `buildObservation`, perturbation/observability and stance seams.
- `src/_astro/src/islands/PlayScreen.tsx` creates a session through `api.createSession`, submits turns through `api.submitTurn`, advances through `api.advanceSession`, previews through `api.previewCalls`, resumes/branches through `api.resumeSession`/`api.branchSession`, and streams session events.
- Server-side `CreateSessionRequestSchema` enforces `mode: Type.Literal('manual')`; the play screen has no advisor/copilot selector.
- `sessions/observation.ts#redactSeeds` drops only RNG seed keys; `isRngSeedKey` is case/punctuation-insensitive and preserves `seedbank`, seed lots/units/quality. `sessions/manager.ts` only includes `seed` in `SessionView` when `seedVisible` is true.
- `preview-details.ts#previewDetails` filters any key matching `/seed/i`.

## Broken or missing

- No defect found in the save/resume or seed-redaction seam.
- Note: the human leaderboard groups by `modelKey` only (`sessions/leaderboard.ts#buildHumanLeaderboard`); provider is always `human`, so no cross-provider merge is possible today.

## Fix

- None required for this lens. If human providers expand beyond `human`, key the board by `provider + modelKey`.
