# 06 — Condition

> Stage 6: body-condition drift driven by unmanaged fly and lameness pressure.

## Design intent (docs)

- `bodyConditionScore` maps live/target weight ratios 0.9/0.8/0.7/0.6 → 5/4/3/2/1; `bcsTrend` fits a least-squares slope with a ±0.05 dead band: `lat.md/nutrient-herd-detail.md` §Body condition and hazards.
- `conditionDrift` ties reserves to condition and health: `lat.md/nutrient-herd-detail.md` §Reserves and mortality.
- `cullValueCents` discounts a thin cull to 60%: `lat.md/livestock-systems.md` §Genetics and breeding.

## What the code does (source-verified)

- `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` (weight ratio) and `#bcsTrend` (slope, ±0.05 dead band).
- `src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth` (health → 1..5 proxy) and `#conditionDrift` (starts +0.02; subtracts for feed/water/thermal/disease/mineral; heals when health > 0.85 and feed/water sufficient).
- In `herdSufficiency` (`livestock-tick-helpers.ts`): `nextHealthPct = healthPct - deficiency*1.5 - hazardHealthPenalty`; `baseCondition = conditionScoreFromHealth(nextHealthPct)`; `conditionScore = baseCondition + tickConditionOffset`.
- In `livestock.ts#updateLivestock`: `conditionDrift` receives `healthPct`, `feedSufficiency`, `waterSufficiency`, `thermalStress: update.stressLoad` (= `thermalHealthPenalty/4 + disease.severity + overstock*0.25`), and applies `healthDelta`.
- `nextBcsHistory` appends nightly only for herds with a seeded `conditionScoreHistory`; `track_condition` seeds it; `get_welfare_report` and `get_herd_status` publish `bcsTrend`.
- **Husbandry penalties (fly-strike, footbath/lameness, FEC) do not enter `conditionDrift` directly.** They lower `healthPct` via `dHealth` in `adjustedHealthPct`; the next tick's `conditionScoreFromHealth` then follows health.

## Runtime probe (seed 1, current tree)

- Controlled Night-discipline model over the full seed-1 year (112 fly days, 20 wet days), including the engine's +0.25 recovery on each of the 3 non-night ticks:
  - fully managed (shorn + fly control + footbath): end health 100, condition 5, head 40;
  - shorn only: end health 100, condition 5, head 40;
  - unmanaged unshorn: end health 100, condition 5, head 39;
  - footbath-only: end health 100, condition 5, head 40 (F1 suppresses the fly hazard).
- The 120/220-day live-`createLivestockSystem` probes were confounded by an unrelated seeded enteric disease event in seed 1 (disease onset day 82) — it collapsed both managed and unmanaged herds to health 0 / condition 1 / head 21–24 by day 121. The controlled discipline model above isolates the husbandry channel.
- `get_herd_status` and `get_welfare_report` both returned `bcsTrend` for a tracked herd (source-verified).

## What works

- Condition is derived from health and published with `bcsTrend`; `track_condition` lets the agent start/stop the 14-entry history.
- Feed/water shortage, thermal load and disease do drive `conditionDrift`, so condition can fall for real reasons.
- `bodyConditionScore` (weight ratio) and `bcsTrend` are consistent with the docs.

## What is broken or missing for an agent

- **F2 (High, downstream effect):** because the 3-tick/day health recovery cancels the nightly fly/lameness penalty, `healthPct` stays near 100 and condition never moves from 5. In the seed-1 controlled model the unmanaged unshorn flock ended the year at condition 5 — **unmanaged fly and lameness pressure produces no body-condition divergence** for a herd with a normal care ledger.
- **No direct hard-wired condition term for husbandry:** `conditionDrift` has no `husbandry`/`lameness` input; the only path is health → condition on the following tick, which is too small and too slow to register.
- **`tickConditionOffset`** only reflects health/hazard, not the parasite/lifecycle load.
- **BCS trend is only live once tracking is started** (`conditionScoreHistory` absent on default herds), so an agent that never calls `track_condition` cannot see a trend.

## Fixes

- **F2:** pass the husbandry `healthPenalty` through to the day ticks (or cap the per-day recovery at a fraction of the night penalty) so recovered health actually tracks the management.
- Add a bounded husbandry term to `conditionDrift` (e.g. `-flyPenalty * 0.1`) derived from the same `programmePenalties` result, so fly/lameness pressure reaches condition even when health recovers.
- In `herdSufficiency`, compute `nextHealthPct` after applying `dHealth` (or feed `dHealth` into the base condition) so the condition score reflects the current night's penalty rather than lagging one tick.

