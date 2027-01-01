# 10. Single-run guard

## Contract
`withSingleRun` resolves one run database and refuses zero or multiple runs; read-only paths never create a DB (`lat.md/cli-commands.md#Single-run helper`).

## Evidence
- Code: `src/farmbench/cli/with-single-run.ts#withSingleRun` checks `Bun.file(dbPath).exists()` when `readonly`, throws `SingleRunError('No run found.')` without importing `bun:sqlite`; otherwise opens, requires `runIds.length === 1`, closes in `finally`.
- `SingleRunError` is caught by each command and returns exit 1 with the message.
- Command: `verify-run /tmp/fb-cli/missingdir` → exit 1 `No run found.`; `ls /tmp/fb-cli/missingdir` → no such file (no DB created).
- Command: `report`, `replay`, `timeline`, `archive-run` all open read-only (export/import/verify-bundle operate on paths, not a store).

## What works
- Zero/multiple run refusal, read-only non-creation and `finally` close are live.

## Gaps
- `resolveRunDbPath` uses string concatenation (`${root}/run.sqlite`) instead of `join`, harmless on Linux; no traversal guard beyond making the input absolute (documented in `persistence-formats` for run dirs, not here).
- No test in this audit for a directory with two runs; code clearly throws `<label> expects a directory containing exactly one run.`.

## Fix
- None.

