# Stage 6 - Condition

Static re-audit; no runtime probe was run.

## What works (source-verified)

- `bodyConditionScore(kgLive, kgTarget)` maps live/target weight ratios to 1..5
  and `bcsTrend` fits a least-squares slope with a +/-0.05 dead band
  (`src/farmbench/engine/livestock-depth.ts`, lines 17-77).
- `bcsTrend` is now observed in both `get_herd_status`
  (`foundation.ts`, line 491) and `get_welfare_report`
  (`animal-care.ts`, lines 899-901), and the trend buffer is appended nightly
  only for herds seeded by `track_condition` (`nextBcsHistory`, 14 entries;
  `livestock-depth.ts`, lines 144-162).
- `conditionDrift` responds to feed/water shortfall, thermal stress, disease,
  deficiency and low health (`livestock-reserves.ts`, lines 131-188), and the
  Night tick feeds it from `updateLivestock`.
- Fly-strike and lameness penalties reduce health through `dHealth`
  (`livestock-tick.ts`, lines 946-948; `adjustedHealthPct`, lines 371-391).
  Persisted low health then erodes condition through `conditionDrift` (health
  < 0.5 subtracts 0.1/day), so managed and unmanaged herds do diverge - but
  with a one-tick lag and no direct fly term.

## Gaps for an agent

- **Condition is a downstream consequence, not an attributed one.** The
  `HERD_ATTRITION` notice prices predation, heat and paddock parasites, never
  flies or lameness; the agent cannot attribute a condition drop to the
  fly/footbath decisions (Low).
- **Growth-species condition ignores fly/lameness entirely.** For species with
  a growth ratio, condition is `bodyConditionScore(avgWeightKg, cap)` and gain
  is feed x discipline, which carries no fly or lameness multiplier - a
  fly-struck feedlot loses health but not weight gain
  (`livestock-tick-helpers.ts`, lines 310-329; `finalizeHerdTick`, lines
  549-563).
- `cullClassForHerd`'s bounded `lamenessScore` branch is unreachable, so
  condition-driven cull classification never sees lameness
  (`livestock-cohorts.ts`, lines 1682-1691; Low; L6).
- With a footbath-only programme the lameness leg is off (stage 3), so a
  partially managed herd can look better-conditioned than one with no
  programme at all (High consequence under H1).

## Verdict

**Functional for general drift, indirect for this lens.** Condition and BCS
trend are persisted and observed; the fly/lameness contribution is real but
unattributed and, for growth species, absent.
