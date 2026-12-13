# Stage 8 - Evidence and settlement

## Evidence the protections are real (source-derived)

- Locks: state lives in `ToolSession.failureCounts`/`lockedCalls` (`dispatcher.ts:294-295`), is checked before handlers (`:1250`), is cleared exactly on phase change (`:804`, `:1426`, `:1575`, `:1601`), and is echoed in `PhaseLockView` (`tool-codes.ts:113`). The lock is not advisory: it prevents handler execution.
- Deadlines: `DeadlineObservation` is a settlement input with `NAMED_DEADLINE_BASIS = 'persisted-settlement-input'` (`observe-alerts.ts:510`), advisory/projection ids are filtered out (`:517-532`), and enabling tools are registry-validated.
- Dry run: `invokeDryRun` returns the original state (`dry-run.ts:58`), so the dispatcher's state assignment is a no-op; the preview digest is a canonical hash.

## What is cosmetic or bounded

- A full-seed 365-day probe was **not** run in this batch, so end-to-end persistence of these guarantees across a whole season is not re-probed. The source paths above are the season-used paths (`providers/session.ts` calls `invokeTool`/`invokeBatch`, `get_observation` is phase `'*'`).
- `lockedUntilPhase` is a fixed literal `'next phase'` plus a computed `clearingPhase`/`expectedRecoveryTick`; the metadata is only as accurate as `phaseLockRecovery`, which assumes the next phase change clears counts - verified by the four clear sites.

## Open gaps

- F1 (`advance_one_day` preview unfaithful/free), F2 (documented `rest_until_fit` missing), F3 (boundary rejections not counted), F4 (dry-run context not isolated). See [findings-and-fixes.md](findings-and-fixes.md).
