# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the rollup guarantee holds?

## Probe results [runtime-probed]

- `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` (standard ruleset, no zones, so no rollup occurs in that season).
- `state2.ts`: realism 1 m Night close wrote `gridQuality` with `qDayByZone`, closed 52 chunks — the rollup executes in a live tick.
- `pure.ts`: acreage weighting verified on `rollupZoneScalars`; within-zone dilution demonstrated on `qDayRollup`.
- `nav.ts`: synthetic NAV probe produced no measurable delta; no NAV-effect claim is made from it.

## Verdict

The cell→zone→field quality chain is real and settles into crop completion/NAV through source-verified callers. But the persona cannot observe the rollup: no tool exposes `qDayByZone` or `nutrientQByZone`, and the standard seeded year has no zones. The two substantive correctness gaps are within-zone dilution (F1) and the unobservable quality factor (F2).

## Fix

Add a scripted `realism_v1 --cellM 5` seeded driver that plants two uneven zones, applies a quality-degrading event, runs several Nights and records in the result: per-zone cell means, acreage-weighted field quality, `qDayByZone`, growing-crop NAV before/after, and the rollup cache hit/bump count. Expose the same fields via `get_zone_detail`/`get_grid_status`.
