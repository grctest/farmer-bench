# 7. Profit

Does a fixed-seed 365-day year reward early response and punish ignored
warnings, or are the indices cosmetic no-ops?

**Status: partially verified — the mechanism is consequential in source and the
danger bands are reachable at seed 1; a full 365-day NAV counterfactual was not
run.**

## Why the indices are not cosmetic

- `thermalBandsForDay` adds `thermalHealthPenalty` and `thermalMortality` from
  the heat/cold bands (`src/farmbench/engine/livestock-ration.ts:1122`).
- `thermalReserveForHerd` adds the wind-chill leg (`livestock-tick.ts:243`).
- `thermalFactor` from `heatFactorForHerd` drives
  `effectiveDiscipline.gainMultiplier`, `effectiveDiscipline.yieldMultiplier`
  and `mortalityRate` (`livestock-tick.ts:933`).
- The tick settles `heatLossCents = (1 - thermalFactor) * valuePerHead * head *
  0.02` at Night (`livestock-tick.ts:895`) and feeds `thermalMortality` into
  `settleMortality` (`livestock-tick.ts:1563`).
- Warm weather also feeds breeding loss: `thiConceptionPenalty` →
  `gestationLossProbability` (`livestock-breeding.ts:354`, `365`;
  `livestock-tick.ts:787`).
- A sheltered herd's `thermalFactor`/penalty is measurably lower, so acting on
  the warning has a direct NAV path.

## Seed-1 exposure (365-day census)

Computed from the same `weatherForStateRead` authority the tick uses, with the
run's persisted climate:

| Metric | Value |
|---|---|
| Dynamic heat-danger days | 33 |
| Cold-danger days (wind chill ≤ -12 °C) | 48 |
| Max THI | 92 (day 150) |
| Min wind chill | -19 °C (day 309) |
| Max wind speed | 12.5 m/s |
| Fixed THI-80 days | 78 (45 disagree with the live rule) |

So a seed-1 herd is genuinely exposed to both heat and cold danger during a
single year; the indices are not unreachable.

## What was not verified

- A full 1,460-phase dispatcher season was not executed: each `end_phase` takes
  ~0.7 s, so a full year is ~17 minutes per arm. The 365-day census above used
  the seeded weather authority directly.
- The declared lens counterfactual
  `thermal-index-early-warning-farmer` in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:1094` is a **declared
  proxy**, not a THI exercise: `herdLens(...)` applies a `HERD` patch from
  `HEALTHY` (healthPct 100, valueCents 600,000) to `WEAK` (healthPct 45,
  valueCents 200,000) via `herdTransform`. It proves the hero/control valuation
  path, not that the index functions produced the delta.
- No fixed-seed NAV delta between a "warned and responded" herd and a passive
  herd was measured; this is the remaining gap for a `verified` (economic)
  verdict.

## Verdict for this stage

The index-to-consequence path is real and the bands are reachable, so the
"cosmetic no-op" hypothesis is rejected on source and reachability. The
"early response beats ignored warnings" claim is plausible from the mechanism
but not measured end-to-end in this pass. To close it, run two seeded seasons
with the same seed: arm A calls `manage_livestock action:shelter
shelterKind:barn` on the first heat/cold warning; arm B never acts; compare
terminal NAV and herd health.
