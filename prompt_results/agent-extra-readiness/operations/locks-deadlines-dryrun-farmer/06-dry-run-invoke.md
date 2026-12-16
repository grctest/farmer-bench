# Stage 6 — Dry-run invoke

Question: does `invokeDryRun` return a faithful preview without side effects?

## What works

- **source-verified** `invokeDryRun` returns
  `{ state (original), code: result.code, data: { dryRun: true, tool, code, data, stateChanged, previewDigest, previewChanges } }`
  (`dry-run.ts:41-60`), where `previewDigest` is a canonical hash of the preview state and
  `previewChanges` are the sorted top-level state sections whose hash changed.
- **source-verified** the digest never returns the state itself, so the preview is bounded.
- **source-verified** the wrapper is exercised by `tests/unit/runner/dry-run-safety.test.ts`
  (a mutating tool invoked with `dry_run: true` leaves farm state unchanged).

## Gaps

- `previewChanges` is top-level only (`Object.keys(state)`), so a change nested inside `fields`
  or `workOrders` is reported as one coarse section.
- `stateChanged` is derived from the digest comparison of the *cloned* state, so a handler that
  mutated only the shared context would report `stateChanged: false` while having leaked.

## Fix

- Report per-section before/after digests, and run dry runs with an isolated context (stage 5).
