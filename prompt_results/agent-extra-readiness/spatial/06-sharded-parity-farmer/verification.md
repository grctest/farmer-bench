# Verification

## Method

- Source-only audit of the named `lat.md` docs (`spatial-realism`, `spatial-internals`, `validity`, `simulation`, `tool-domains`, `tool-catalog`, `design-decisions`) and named source files.
- Caller tracing by workspace grep over `src/`, `scripts/`, `tests/` (`*.ts`).
- No harness run (`runPerformanceProfile`), `bun` run, app start, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Verified in source

- `nightCloseShardedInline` accepts a caller shard count (no hard-coded single shard).
- `runPerformanceProfile` compares sync and sharded values with `Object.is` at shard counts 1, 2, 4 and 8 and records digests and worker counts.
- `syntheticNightCloseInput` uses `layers: 1` and one field.
- `gridShardSum` strides by `layers` from each shard start.
- Neither close path mutates run state; the runner's Night close is `closeDayCell`.
- `verifyNightCloseParity` has no live caller; `benchNightClose` does not exist.

## Not verified (needs runtime)

- The actual sync and sharded values on the synthetic input.
- Whether the live `GRID_SHARD_PARITY` notice reports divergence on a real multi-layer field.
- The published performance profile artifact and its `parity` fields.

All are marked **not re-probed** in the documents.
