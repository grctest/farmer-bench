# Coverage-run-cap-fallback farmer audit

Lens: the logged permille fallback is triggered by the RLE run cap and cell cap, not by raster resolution, and coverage invariants hold. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Overall verdict

**Partially functional.** Both caps do drive the permille fallback in `advanceWorkOrder`, and the fallback note reaches the live effect stream. Weaknesses: the note never states the permille actually committed and embeds resolution-dependent counts; a stale doc claims a 100,000-column check that no longer exists; and `assertCoverageInvariants` bounds only the column coordinate by the cell cap.

**Technical result:** cap-driven fallback is live and observable as a `WORK_ORDER_MASK_FALLBACK` effect; invariants are asserted on every advance and every tool result.
**Economic result:** progress stays acres-exact on both paths, so the fallback does not distort completion or settlement; the loss is diagnostic (an agent cannot read which cap fired or the committed permille from the note alone).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Order creation | [stage-2-order-creation.md](stage-2-order-creation.md) | Functional |
| 3 Rasterization | [stage-3-rasterization.md](stage-3-rasterization.md) | Functional |
| 4 Run-cap boundary | [stage-4-run-cap-boundary.md](stage-4-run-cap-boundary.md) | Functional |
| 5 Cell-cap boundary | [stage-5-cell-cap-boundary.md](stage-5-cell-cap-boundary.md) | Functional at live caller (silent in direct helper) |
| 6 Fallback text | [stage-6-fallback-text.md](stage-6-fallback-text.md) | Partial |
| 7 Invariant check | [stage-7-invariant-check.md](stage-7-invariant-check.md) | Partial |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Not verifiable at runtime |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification: [verification.md](verification.md).

## Key sources

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP`, `#WORK_ORDER_MASK_CELL_CAP`, `#WORK_ORDER_MASK_FALLBACK_NOTE`, `#assertCoverageInvariants`, `#advanceWorkOrder`
- `src/farmbench/engine/scheduler/index.ts` (note -> effect, 1038-1052)
- `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/spatial-internals.md#Cell addressing and hashing`

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**. All four
findings were re-derived from current source; runtime remains **not re-probed**. Counts:
**3 confirmed / 1 corrected / 0 invalidated / 0 new**. F12-1 is corrected from Medium to Low: the
fallback note is not transient - the `emit` effect is persisted as a `NoticeState` and exposed by
observation - so the remaining defect is diagnostic precision (no committed permille, no
per-order fallback flag).
