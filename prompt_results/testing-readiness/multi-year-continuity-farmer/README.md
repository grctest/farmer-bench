# Multi-year continuity farmer (2–3 year horizon)

Audit of FarmBench's multi-year continuity: what persists, what ages, and what
resets when a farm runs past 365 days on the same seed.

## Verdict

**Partially functional** (source-verified, runtime not re-probed).

The multi-year clock arithmetic, stored-quality aging, perennial bearing,
certification/lease day math and stewardship report are all implemented and
year-index-aware in source. Work-order carry-over is deliberately bounded at 21
days, and there is no committed multi-year golden artifact to catch a silent
year-boundary reset. No runtime probe was authorized, so end-to-end continuity
across a live `--years 2` run is not verified.

- Technical result: multi-year state is largely year-indexed rather than reset
  (see the stage documents).
- Economic result: not re-probed. Only source-level reachability is established.

## Documents

| File | Area |
| --- | --- |
| [stage-clock-and-carryover.md](stage-clock-and-carryover.md) | Clock rollover, absolute day math, paused/overdue work orders |
| [stage-quality-perennials.md](stage-quality-perennials.md) | Stored crop quality, perennial blocks, rotation memory |
| [stage-certification-lease-upkeep.md](stage-certification-lease-upkeep.md) | Certifications, leases, upkeep debt, stewardship |
| [stage-persistence-observation.md](stage-persistence-observation.md) | Snapshots/archives, scoring, retention, observation |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regressions |
| [verification.md](verification.md) | What was verified, what was not, queries, fixed setup |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days, runtime marked **not re-probed**. Evidence classes used:
`source-verified`, `committed-artifact`, `historical`.
