# Verification

## Method

- Source-only audit of the named `lat.md` docs (`weather`, `spatial-realism`, `spatial-internals`, `simulation`, `tool-domains`, `tool-catalog`, `engine-support`, `architecture`, `design-decisions`) and the named source files.
- Caller tracing by workspace grep over `src/`, `scripts/`, `tests/` (`*.ts`).
- No dispatcher/script probe, `bun` run, app start, full test suite or live model provider, per `_rerun/RULES.md`. Determinism is argued from the pure, coordinate-keyed shape of `cellDelta`/`uniform`; it was **not re-probed**.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Verified in source

- `cellDelta` is called inline by `updateDirtyChunks` (`grid-tick.ts:721`).
- `cellWeatherInputs` is imported (`grid-tick.ts:138`) and called (`:736`) by the live tick.
- `hailSwathForDay` is called by the live tick (`grid-tick.ts:663`) and by `cellWeatherInputs`' geometry path.
- `precipMm`, `tMinC`/`tMaxC`, `hailSwath01` and `driftExposure01` each have a consumer in `grid-tick.ts`.
- `driftExposure01`'s consumer multiplies a deposit layer that no live application writes.

## Not verified (needs runtime)

- Two same-seed `cellDelta` calls producing byte-identical output.
- Grid `qDayByZone` changing after a hail day versus a clear day.
- Per-cell moisture divergence across a field after a convective day.

All are marked **not re-probed** in the documents.
