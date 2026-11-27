# Stage 6 — Condition

**Question:** do managed and unmanaged herds diverge in body condition?

**Design intent:** `lat.md/nutrient-herd-detail.md#Body condition and hazards` describes `bodyConditionScore` and condition drift from reserves/health.

**Source-verified chain:**
- `src/farmbench/engine/livestock-depth.ts:18` — `bodyConditionScore(kgLive, kgTarget)` maps live/target ratios 0.9/0.8/0.7/0.6 to scores 5/1.
- `src/farmbench/engine/livestock-tick-helpers.ts:11,289` — `nextBcsHistory` writes nightly condition history from `bodyConditionScore`.
- `src/farmbench/engine/livestock-reserves.ts:136` — `conditionDrift` starts at +0.02/day and subtracts for water/feed shortfall, disease and thermal stress.
- `src/farmbench/engine/livestock.ts:294-302` — the live herd update calls `conditionDrift({conditionScore, feedSufficiency, waterSufficiency, healthPct, thermalStress: update.stressLoad})` and applies `drift.healthDelta`.
- `src/farmbench/engine/livestock-tick.ts:1280` — `stressLoad` is `thermalHealthPenalty/4 + activeDisease.severity + overstock*0.25`; `programmePenalties` health terms reach `finalizeHerdTick` health at `:355-362`.

**Assessment:** Divergence is real but **indirect**: an unmanaged herd loses health (`dHealth`) and head (`dMortality`), and stressLoad feeds `conditionDrift`, so condition drifts down over a fly/lameness season. There is no direct "fly strike → BCS" term; the causal chain passes through generic health/stress. Source-derived, not runtime-probed.

**Finding (LOW):** observation does not publish `bcsTrend` in the per-herd view despite `lat.md/nutrient-herd-detail.md:53` documenting `bcsTrend`; the agent cannot see the direction of condition drift from observation alone. **Fix:** export `bcsTrend` alongside `conditionScore` in `observe-views.ts` herd projection.
