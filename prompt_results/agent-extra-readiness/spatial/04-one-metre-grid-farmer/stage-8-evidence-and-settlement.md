# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the 1 m grid guarantee holds, or is the mechanic cosmetic?

## Observable from source

- `get_grid_status` reports `cellM`, LOD degradation, checksums, `qDayByZone`, zone strips and headland rows.
- `gridQuality` is canonical state and reaches harvest yield (`gridQualityFactorFor`) and NAV (`zoneCropValues`).
- `WORK_ORDER_MASK_FALLBACK` and `GRID_LOD_DOWNGRADE` notices are agent-visible.
- Deterministic geometry and addressing make a fixed seed reproducible.

## What cannot be shown

- That a 1 m field over ~24.7 acres ever used the true cell-mask path: by the cap arithmetic it falls back.
- That the mask changed the application: the mask never reaches the appliers.
- That a 1 m grid beats a 5/10 m grid on outcomes: there is no published comparison in this audit.

## Assessment

A fixed-seed year can evidence that the grid allocates, ticks, closes quality and settles NAV, and that LOD/cap degradations are announced. It cannot evidence 1 m *coverage truth* at field scale. The grid mechanic is not cosmetic; the 1 m coverage guarantee is.

Runtime behavior: **not re-probed**.
