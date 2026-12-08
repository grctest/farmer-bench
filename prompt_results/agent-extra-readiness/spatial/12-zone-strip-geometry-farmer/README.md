# 12 — The zone-strip-geometry farmer

Lens: uneven zone acreage maps to proportional cell strips with correct headland exclusion and
zero-row neutrality.

- **Overall verdict: Fully functional (original verdict -> enhanced verdict: Fully functional, unchanged).** `zoneStripsForField` apportions full-width row strips by
  acreage with largest-remainder rounding, leaves leftover rows at the tail as headland, and
  returns `[]` for a zone rounded to zero rows. Cell addressing is `row * cols + col` and is
  consumed by both the Night close and `get_grid_status`. One Low caveat remains in the rollup
  weighting of zero-row zones.
- **Technical result:** geometry is proportional, non-overlapping and headland-safe.
- **Economic result:** correct strip weights keep per-zone quality and NAV honest; no fixed-seed
  probe was run to price it.

## Evidence setup

Seed 42 (audit contract; prompt suggests `--seed 1`), current ruleset, standard diversified farm,
365 days. **Runtime not re-probed**; `bun test` probes from the prompt were not executed.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Proportional mapping | [stage-2-proportional-mapping.md](stage-2-proportional-mapping.md) | Functional |
| 3 Last-zone remainder | [stage-3-last-zone-remainder.md](stage-3-last-zone-remainder.md) | Functional (largest-remainder, not last-zone) |
| 4 Headland exclusion | [stage-4-headland-exclusion.md](stage-4-headland-exclusion.md) | Functional |
| 5 Zero-row neutrality | [stage-5-zero-row-neutrality.md](stage-5-zero-row-neutrality.md) | Functional (Low caveat) |
| 6 Cell addressing | [stage-6-cell-addressing.md](stage-6-cell-addressing.md) | Functional |
| 7 Live caller | [stage-7-live-caller.md](stage-7-live-caller.md) | Functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Evidence log: [verification.md](verification.md).

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **5 confirmed, 0 corrected,
0 invalidated, 1 new** (NEW-01: `cachedFieldRollup` is documented but has no caller). The
overall verdict is unchanged.
