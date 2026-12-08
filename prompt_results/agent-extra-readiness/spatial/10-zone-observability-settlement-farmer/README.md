# 10 — The zone-observability-settlement farmer

Lens: zonal crop lifecycle and per-zone settlement settle each planted zone exactly once.

- **Overall verdict: Partially functional (original verdict -> enhanced verdict: Partially functional, unchanged).** Per-zone planting, advancing and harvesting are
  real engine mutations, `advanceAllZones` advances each planted zone exactly once per tick, and
  `applyZoneCompletion` is idempotent. The weak seam is harvest settlement: when a zone is not
  ready or is PHI-blocked at commit time, `applyZoneDECommit` returns state unchanged while the
  zone has already been marked committed, with no settlement-time notice.
- **Technical result:** fan-out planning covers every requested zone (deduped), skips are
  head-lined at booking, and commit is bit-guarded. The silent-at-settlement harvest skip is the
  one real correctness/observability gap.
- **Economic result:** a booked-but-skipped harvest zone pays machine/labour time and yields
  nothing; no fixed-seed probe was run to price it.

## Evidence setup

Seed 42 (audit contract; prompt suggests `--seed 1`), current ruleset, standard diversified farm,
365 days. **Runtime not re-probed**; `realism_v1` zonal behavior is source-verified. Note: the
prompt says zones/VRA are unavailable under `standard`, which matches `gridTickEnabled`
returning false for `standard` (`grid-tick.ts:328-332`) even though `SPATIAL_DEFAULTS` keeps
zones enabled.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Plan fanout | [stage-2-plan-fanout.md](stage-2-plan-fanout.md) | Functional |
| 3 Mixed-field notice | [stage-3-mixed-field-notice.md](stage-3-mixed-field-notice.md) | Functional |
| 4 Plant | [stage-4-plant.md](stage-4-plant.md) | Functional |
| 5 Advance | [stage-5-advance.md](stage-5-advance.md) | Functional |
| 6 Harvest | [stage-6-harvest.md](stage-6-harvest.md) | Partially functional |
| 7 Settlement | [stage-7-settlement.md](stage-7-settlement.md) | Functional (idempotent) |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Evidence log: [verification.md](verification.md).

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **4 confirmed, 1 corrected,
0 invalidated, 2 new** (F10-01 corrected with extended scope; NEW-01 lot-id collision; NEW-02
zoned harvest bypasses grain settlement). The overall verdict is unchanged.

Stale-reference correction: the Evidence setup note says `gridTickEnabled` returns false for
`standard`; current source has no ruleset check - `gridTickEnabled` is true whenever a field
carries both a grid ref and zones (`grid-tick.ts:328-332`), and `RulesetId` is only
`realism_v1` (`state/advanced-systems-state.ts:15`). The `SPATIAL_DEFAULTS` observation was
right; the "false for standard" clause is not (source-verified).
