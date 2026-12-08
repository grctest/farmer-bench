# 09 — The LOD-delta farmer

Lens: LOD coarsening is bounded, warned, and keeps dirty-chunk delays replayable.

- **Overall verdict: Partially functional** -> **Partially functional** (unchanged after
  re-verification). Bounded `1 → 5 → 10` coarsening, a non-null
  downgrade warning that reaches the briefing, and deterministic dirty-chunk delta replay all
  exist and have live callers. The LOD memory guard is nevertheless unsound near the cap: the
  reuse test compares *exact allocated* bytes against `maxGridMB` while the decision uses a
  *floor-based estimate*, so a field can be reallocated (and its raster/dirty progress reset)
  on every tick.
- **Technical result:** coarsening ladder and warning are implemented and observable; delta
  encode/decode round-trips exactly. LOD allocation is not stable at the boundary.
- **Economic result:** not directly a profit lever; a reallocation thrash silently resets a
  season's grid truth, which can only degrade quality/NAV. No fixed-seed dispatcher probe was
  run to price it.

## Evidence setup

Seed 42 (shared audit contract; the prompt suggests `--seed 1`), current ruleset, opening
scenario "standard diversified farm", horizon 365 days. **Runtime not re-probed** in this
audit; all claims are source-verified or committed-artifact.

### Enhancement pass

Re-verified against current source: 6 confirmed, 2 corrected (`F09-03`, `F09-05`), 0
invalidated, 0 new. No severity changed and no stage verdict changed. Runtime not re-probed
(seed 42, current ruleset, standard diversified farm, 365 days). See
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Memory estimate | [stage-2-memory-estimate.md](stage-2-memory-estimate.md) | Partially functional |
| 3 Bounded coarsening | [stage-3-bounded-coarsening.md](stage-3-bounded-coarsening.md) | Functional |
| 4 Warning reach | [stage-4-warning-reach.md](stage-4-warning-reach.md) | Functional |
| 5 Dirty chunks | [stage-5-dirty-chunks.md](stage-5-dirty-chunks.md) | Functional (helper advisory) |
| 6 Delta determinism | [stage-6-delta-determinism.md](stage-6-delta-determinism.md) | Functional |
| 7 Round-trip | [stage-7-round-trip.md](stage-7-round-trip.md) | Functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Evidence log: [verification.md](verification.md).
