# Verification

## Method

- Source-only audit of the named `lat.md` docs (`spatial-realism`, `scheduler`, `simulation`, `architecture`, `tool-domains`, `tool-catalog`, `spatial-internals`, `design-decisions`) and named source files.
- Caller tracing by workspace grep over `src/`, `scripts/`, `tests/` (`*.ts`).
- No dispatcher probe, `bun` run, app start, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Verified in source

- `SPATIAL_DEFAULTS.cellM = 1`; opening fields carry `gridRef` + zones.
- `CHUNK_CELLS = 64`; `gridGeometryFor` is the single geometry authority.
- `allocFieldGrid` is called by the live `ensureFieldGrid` and by `restoreGrid`.
- `cellRngIndex = offset * 256 + salt` over frozen geometry.
- `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR = 1460`; the grid tick runs from the agronomy system each phase.
- `coverageGridForOrder` returns `null` above 100,000 cells and the fallback note reaches the live effect stream.

## Not verified (needs runtime)

- Actual raster allocation and 1,460 tick count in a `--seed 1` season.
- Whether the `WORK_ORDER_MASK_FALLBACK` notice appears for a real 40-acre order at 1 m.
- LOD downgrade on a field large enough to exceed 256 MB.

All are marked **not re-probed** in the documents.
