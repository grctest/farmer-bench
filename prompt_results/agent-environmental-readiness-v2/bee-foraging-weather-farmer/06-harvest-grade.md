# 6. Harvest and grade

**Lens question:** Does weather-depressed nectar actually reduce extractable
honey, grade and settlement to cash?

**Verdict:** Harvest and cash settlement work; honey **quantity** is
weather-driven (inherited from nectar), but honey **grade** is not driven by
forage weather.

## Design intent (docs)

- `lat.md/livestock.md#Apiary` — `harvestCapacity` and `buyerStanding` make
  honey saleable; `harvestApiaryHoney` records one successful harvest per
  apiary day and `manageBeesExtraction` is read-only.
- `lat.md/livestock.md#Winter ration and honey storage` — storage and winter
  settlement grade the lot from moisture, purity, taint, temperature, humidity
  and days.
- `lat.md/environmental-systems.md` — apiary smoke taint is graded by
  `smokeHoneyTaintRisk` into `honeyGrade`.

## Current implementation (source)

- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  converts hive honey to a `honey_extracted` lot. The grade is derived from
  `honeyGradeFromHiveState` and `entry.honeyGrade` (worst grade wins); the
  tool rejects a second harvest in the same day and capacity-bound partial
  harvests.
- `src/farmbench/engine/apiary-quality.ts#honeyGrade` grades on moisture
  (≤18.6 % A, ≤20 % B, ≤22 % C, else processing), floral purity (≥90 A,
  ≥80 B), crystallisation, residue violation and smoke taint.
- `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState` applies a
  health penalty to floral purity (`max(0, 70 - health) * 0.2`).
- `src/farmbench/engine/apiary-quality.ts#harvestCapacity` splits
  extraction and storage capacity; `src/farmbench/engine/apiary-harvest-capacity.ts#harvestCapacityPreview`
  shares it with the quote.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
  derives `honeyMoisturePct` from ambient humidity (`15 + (ambientHumidity - 50) * 0.08`)
  and `honeyFloralPurityPct` from bloom activity when not persisted.
- Sale: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  applies `gradeMultiplier`, buyer standing and residue test, and credits cash.

## Evidence

- `source-verified`: `harvestApiaryHoney` calls `honeyGrade` (not flight
  weather); no reference to `forageIndex` or `precipMm` in the harvest file.
- `runtime-probed` (seed `1`): after a season, harvesting 13.87 kg produced a
  30 lb lot, grade **B**, `valueCents: 13500` (health 33.5 pulled purity to
  84.7). Selling 10 lb of that lot credited a `4500` cent cash delta (500¢/lb
  × 0.9 grade B).
- `runtime-probed` (seed `1`): 5 lb sale of an A-grade lot credited
  **2,500¢** cash (500¢/lb, buyer premium 0).
- `source-verified`: honey moisture can change with ambient humidity through
  `settleApiaryWinterAndStorage`, so there is an indirect environmental path
  into grade, but it is ambient humidity, not flight weather.

## What works

- Weather-depressed nectar reduces the quantity of honey on the hive and
  therefore the harvested pounds and settled cash.
- Harvest gates (same-day limit, capacity, withdrawal, contracted colonies)
  are real state mutations; a failed capacity attempt changes nothing.
- The sale path derives grade and price from persisted lot state and settles
  cash; caller grade labels are rejected.

## Gaps

1. **Honey grade is not weather-driven.** A wet, cold, windy season produces
   less honey but the same grade per pound; the `honeyGrade` path never reads
   `forageIndex`, `precipMm` or `windMs`.
2. **The lifecycle counterfactual is synthetic.** The
   `bee-foraging-weather-farmer` lens in
   `src/farmbench/runner/lifecycle-drivers-environmental.ts` patches a honey
   lot's `valueCents`/`grade` directly (`foraging` vs `confined`) rather than
   running the weather-gated foraging path, so it measures the lot-value
   contrast, not the mechanism.
3. **Grade outcome is opaque after harvest.** The agent sees the lot grade but
   cannot read which persisted factor (moisture vs health penalty vs smoke)
   drove it without re-deriving the helpers.

## Fixes

- If weather is intended to affect grade, add a forage-condition term to
  `honeyGradeFromHiveState` (e.g. pass the realised `forageIndex` or a
  drought/humidity stress input) and record it in the lot's provenance; if not,
  document explicitly that weather affects quantity only.
- Make the `bee-foraging-weather-farmer` counterfactual lens drive an actual
  apiary tick (seeded flyable vs grounded days) so the NAV contrast reflects
  the live mechanic.
- Publish the grade inputs (`moisturePct`, `floralPurityPct`, health penalty,
  smoke taint) on the harvest result alongside `honeyGrade`.
