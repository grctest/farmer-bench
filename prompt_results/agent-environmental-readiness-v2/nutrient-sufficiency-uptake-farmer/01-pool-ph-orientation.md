# Stage 1 - Pool and pH orientation

Re-audit, static only. Evidence labels as in `findings-and-fixes.md`; no runtime
probe was run.

## What works (source-verified)

- `get_field_status` publishes the field soil card: texture, organic matter,
  N/P/K pools and pH (observability.ts:591-599), plus WFPS, trafficability
  reason, drainage and field water budget nearby (635-660).
- `get_nutrient_status` adds lime status, stone load, compaction and - when a
  field-level stand exists - the sufficiency profile with per-nutrient rows,
  limiting nutrient, `nutrientQuality` and `phQuality` (observability.ts:
  2565-2653).
- `get_nitrogen_balance` publishes nitrate, WFPS, today's mineralization and
  denitrification, an estimated leaching number and the season ledger
  (mineralized/denitrified/leached) from `NitrogenProcessLedger`
  (observability.ts:2655-2729; soil.ts:1081-1126).
- Soil tests become available after a seeded business-day turnaround and the
  nitrate credit settles once on a Night pass (`settleSoilTestNitrateCredits`,
  soil-test.ts:528-578, called from strip-trials.ts:329-337 on the finance
  system's Night tick).
- Lime advice on the field decision card uses the same `applyLime` response the
  completion settles with, and is explicitly tagged `advisory-projection` /
  `settlementInput: false` (observe-alerts.ts:3509-3539).

## Gaps for an agent

- **Zone pools are unreadable.** `get_zone_detail` says it returns
  "soil/stand/prescription/progress" (observability.ts:1228-1229) but the
  payload has no soil field (1336-1371). `zoneSoils` is returned by no tool
  (grep-verified) even though zoned fertilizer, lime and harvest all read or
  write it. This is M3 in `findings-and-fixes.md`.
- **No sufficiency profile on the scored path.** For zone-planted fields
  `field.cropStand` is undefined, so `get_nutrient_status` returns no profile
  and the default `?? 1` makes every band read "adequate"
  (observability.ts:2595-2617). This is part of C1.
- The profile that is published compares cumulative uptake to the full-season
  potential at yield scale 1, so it reads "deficient" for most of a healthy
  season (M2).
- The nutrient alert fires on adequate P/K rather than deficiency
  (observe-alerts.ts:1262-1274; L2).

## Verdict

**Exposed at field level, not at zone level.** The agent can orient on
`field.soil`, but the pools its zoned inputs actually change are invisible, and
the one sufficiency read that exists is miscalibrated.
