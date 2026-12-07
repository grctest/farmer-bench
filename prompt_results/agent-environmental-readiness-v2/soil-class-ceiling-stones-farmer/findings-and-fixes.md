# Findings and fixes - soil class ceiling stones farmer

Severity-ranked. Counts: Critical 0, High 1, Medium 2, Low 2.

---

## High

### H-1 Zoned planting bypasses the soil-class yield ceiling
- Evidence: `plantZone` calls `yieldPotential({ ..., soilClassMultiplier: 1 })` (`src/farmbench/engine/crop-zones.ts:498`) and `createCropStand({ ..., soilClassMultiplier: 1 })` (`crop-zones.ts:540`). `lat.md/crops.md` states every field opens with two zones in the single realism mode, so zoned planting is the normal path.
- Impact: the inherent class ceiling - the whole point of this lens - is not applied to zoned stands; a class-C field yields as if class A+.
- Fix: pass `soilClassYieldMultiplier(field.soilClass)` at both call sites, and add a test that a zoned class-C stand has a lower potential than a zoned class-A stand.

---

## Medium

### M-1 Harvest grading passes `soilClass: undefined`
- Evidence: `soilGradingQualityFactor({ soilClass: undefined, ... })` (`src/farmbench/engine/crop-completion-harvest.ts:700`).
- Impact: the ceiling is applied only once, at whole-field planting, and never at harvest; combined with H-1 it is absent entirely for zoned crops.
- Fix: pass the field class, or document the single-application design and guarantee it at planting for every path.

### M-2 Compact observation publishes only bare `soilClass`
- Evidence: `buildObservation` exposes `soilClass` without the multiplier, slope, compaction risk, stone load or lime staleness; those appear only in `get_field_status`/`get_soil_report` (`src/farmbench/tools/registry/observe.ts:1086`, `observe-views.ts:2064`).
- Impact: an agent reading the default observation cannot see the ceiling or the grading levers before locking a crop plan.
- Fix: add `soilClassMultiplier`, `slopePct`, `stoneLoad`, `compaction` and `limeStale` to the compact observation with enabling tools.

---

## Low

### L-1 Three-season lime rule cannot mature in a 365-day run
- Evidence: `LIME_STALE_SEASONS = 3` but the default window is `LIME_STALE_DAYS_WITHIN_HORIZON = 274` (`src/farmbench/engine/soil-grading.ts:397-410`); `paybackBeyondHorizon` is returned only when the three-season rule is explicitly requested.
- Impact: the published rule and the default behavior differ; the agent may misread a within-season stale flag.
- Fix: always include the disclosure reason in the agent-facing status.

### L-2 Stone machine damage is gated behind a separate rock outcome
- Evidence: `stoneDamageProbability` is consulted only inside `if (rockOutcome.damageCostCents > 0 ...)` (`src/farmbench/engine/crop-completion-harvest.ts:267`).
- Impact: a stony field takes no harvester damage unless the rock outcome already fires, making the stone cost unpredictable.
- Fix: roll `stoneDamageProbability` independently of `rockOutcome.damageCostCents`.
