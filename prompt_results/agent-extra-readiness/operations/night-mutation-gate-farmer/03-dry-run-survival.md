# Stage 3 — Dry-run survival

Question: does `invokeDryRun` still produce a preview without mutating during Night?

## What works

- **source-verified** `src/farmbench/tools/dry-run.ts#invokeDryRun` clones state and args with
  `structuredClone`, invokes the tool on the clone, and returns `{ state, code, data: preview }`
  with the original state untouched; `previewDigest` is a canonical hash, never the state.
- **source-verified** `withDryRun` routes `dry_run: true` to `invokeDryRun`, and the
  dispatcher validates `toolAcceptsDryRun(name)` (dispatcher.ts:1208) before dispatch.
- **source-verified** `advance_one_day` with `dry_run: true` is short-circuited to an `OK`
  preview even during Night (dispatcher.ts:1383-1395).

## Gaps

- **The Night gate does not know about dry run.** `rejectionRead` is computed from
  `isReadOnlyTool(tool)` only (dispatcher.ts:1249); for a mutating tool the gate rejects with
  `PHASE_NOT_ALLOWED` before `withDryRun` can clone state (dispatcher.ts:1250-1270). This
  contradicts `lat.md/simulation.md#Phase clock`, which states dry-run previews remain
  callable at Night. `advance_one_day` works only because of its own special case.

## Fix

- In `invokeToolCore`, compute `const dryRunRequested = asRecord(args)['dry_run'] === true && toolAcceptsDryRun(name)`
  and treat it as read-only in the Night gate (still charging a round as reads do). Add a dispatcher test: Night + `store_grain { dry_run: true }` returns a preview with unchanged state.
