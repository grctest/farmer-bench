# Coverage run-cap fallback farmer - agentic readiness audit

Narrow lens: **the logged permille fallback is triggered by the RLE run cap and cell cap, not by raster resolution, and coverage invariants hold** through the public tool surface and the 365-day season.

- **Verdict:** the fallback is live, logged and agent-visible: both caps funnel into `permilleBandsForProgress`, the note is routed as a `WORK_ORDER_MASK_FALLBACK` notice, and `assertCoverageInvariants` runs after every advance and on every state commit. Three low-severity gaps: the note text does not discriminate the two caps or state the permille, the null from `coverageGridForOrder` carries no reason (one silent fallback path remains), and `MAX_COVERAGE_COLS` is a dead constant whose documentation contradicts the source.
- **Severity counts:** Critical 0, High 0, Medium 0, Low 3. See [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence style:** source-only (symbol + live-caller chain). No dispatcher or `--seed 1` runtime probe was executed in this batch; runtime behaviour is **not re-probed** (see [verification.md](verification.md)).

## Stage documents

1. [Orientation](stage-1-orientation.md) - coverage/cell-addressing contract before ordering.
2. [Order creation](stage-2-order-creation.md) - bounded cell grid on a coverage order.
3. [Rasterization](stage-3-rasterization.md) - encoded coverage runs from the worked mask.
4. [Run-cap boundary](stage-4-run-cap-boundary.md) - `WORK_ORDER_MASK_RUN_CAP`.
5. [Cell-cap boundary](stage-5-cell-cap-boundary.md) - `WORK_ORDER_MASK_CELL_CAP` and the null path.
6. [Fallback text](stage-6-fallback-text.md) - `WORK_ORDER_MASK_FALLBACK_NOTE`.
7. [Invariant check](stage-7-invariant-check.md) - `assertCoverageInvariants`.
8. [Evidence and settlement](stage-8-evidence-settlement.md) - observable fallback in settled state.

## Design sources

- `lat.md/scheduler.md#Coverage encoding and zone commits`
- `lat.md/spatial-internals.md#Cell addressing and hashing`
- `README.md` (root)
