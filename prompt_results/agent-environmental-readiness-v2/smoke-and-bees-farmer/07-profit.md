# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward avoiding smoke and punish ignoring it,
or is smoke entirely inert for bees?

## What the design says

- `lat.md/environmental-systems.md#Environmental readiness integration` — the
  committed evidence for environmental effects is the paired lens set in
  `scoring#NAV and counterfactual evidence`.
- `lat.md/livestock.md#Apiary` — honey is sold through `sell_product`; grade
  cuts payable cash.
- `README.md` — the score is net asset value at the end of the year.

## What the code does (source-verified)

- `src/farmbench/runner/lifecycle-drivers-environmental.ts` declares the lane
  `smoke-and-bees-farmer` as a `lotLens` on `honey_extracted` grade:
  careful `{ valueCents: 100_000, grade: 'A' }` vs control
  `{ valueCents: 28_000, grade: 'processing' }`, arms
  `['smoke-clear', 'smoke-tainted']`.
- `lotLens` injects a 100 lb `CF-LOT` into inventory and prices it through the
  same NAV computation; it does not simulate a smoke episode.
- Live honey economics: `honey_extracted` base price 500¢/lb
  (`catalog/data/products/livestock.json`); hive cost 25,000¢
  (`catalog/data/apiary/apiary.json`); grade multipliers 1 / 0.9 / 0.72 / 0.4.
- `src/farmbench/engine/bees.ts#updateColony` scales nectar by the smoke-aware
  `forageWeather`; `settleApiaryWinterAndStorage` accrues `smokeTaintPct`;
  harvest settles the lot at the tainted grade.

## Runtime probes (seed `1`)

- **Declared counterfactual:** `lensArmState(state, 'smoke-and-bees-farmer')`
  + `computeNav`: careful 22,237,700¢ vs control 22,165,700¢, delta
  **+72,000¢**, `CF-LOT` 100 lb grade A (100,000¢) vs processing (28,000¢).
- **Daily production:** day-150 honey gain 0.0301 kg (smoke 0) → 0.0093 kg
  (smoke 80) → 0 (smoke 100).
- **Full year (1 hive, seed 1):** live smoke peak 3.87 kg with taint 100% →
  `processing`; clean air peak 6.03 kg, taint 0, grade A/B. Terminal population
  4,811 (live smoke) vs 5,637 (clean).
- **Harvest/sale value:** 30 kg (66 lb) harvested at taint 0 grades A and
  values 33,000¢; at taint 30 grades `processing` and values 13,200¢ (−60%).
  Those probe stocks are larger than a typical first-year colony: the clean-air
  full-year yield (~6 kg = 13.2 lb × 500¢) is roughly 6,600¢, about 26% of the
  25,000¢ hive cost (see the harvest probe in
  [verification.md](verification.md)).

## Interpretation

- Smoke is **not inert**: it cuts honey yield, cuts honey grade and price,
  and reduces colony population/health. The declared counterfactual is
  positive (+72,000¢ NAV). Avoiding smoke is the right objective.
- However, the agent **cannot avoid** it in the current model: the daily smoke
  index is a uniform 0–100 draw (182 restricted days on seed 1), taint is a
  permanent colony accumulator that saturates to processing by ~day 120, and
  the only lever is `manage_bees action=clean_storage` (1,200¢ for 25 points).
  A year's honey is therefore reliably degraded regardless of whether the
  agent "respects" smoke, so the reward signal is an always-on penalty rather
  than a decision-dependent outcome.
- The apiary's standalone honey economics are tight in one year: a
  25,000¢ hive produces ~6 kg (~13 lb) of clean honey ≈ 6,600¢ at 500¢/lb,
  so honey revenue alone does not repay the hive in 365 days. Pollination
  contracts and retained hive asset value are what make the enterprise
  pay back; a smoke lens that also depresses forage and taint therefore has a
  measurable NAV cost even in the first year.

## Findings

### P-01 [Medium] The reward is real but not agent-controllable

The smoke lens rewards clean honey and punishes ignored smoke
(+72,000¢ counterfactual; 60% harvest value loss at taint 30), but the
permanent-tick taint model and the 50%-of-days uniform smoke draw mean the
control arm (processing) is the default outcome of a normal year. An agent
that curtails forage work and cleans storage still cannot keep grade A past
mid-season.

**Fix:** land T-01 (accrue taint only while honey is present and clear/scale it
on harvest) and W-03 (calibrate the daily smoke baseline) so the careful arm
can actually preserve grade across a season. Optionally add a per-day
`smokeIndex` forecast (already available in `workWindowForecast`, 3 days) to
the apiary readout so planning is possible.

### P-02 [Low] One-year apiary payback is thin

The 25,000¢ hive vs ~6,600¢ clean honey yield means the apiary lens measures a
small fraction of NAV; smoke's effect on the apiary is real but small relative
to farm-level NAV. This is an economic-balance observation, not a wiring bug.

**Fix (product decision):** if the smoke-and-bees lens is meant to be a
material decision driver, check the apiary catalog hive cost / nectar flow
calibration against the published honey price, or keep the lens as a
consequence-of-quality check rather than a profit centre.

## Status

- Evidence classes: `doc-derived`, `source-verified`, `runtime-probed`
- Outcome: smoke **is consequential** (yield, grade, value, colony health,
  positive counterfactual NAV), but the current calibration makes avoiding
  smoke unobtainable and the one-year honey margin thin.
