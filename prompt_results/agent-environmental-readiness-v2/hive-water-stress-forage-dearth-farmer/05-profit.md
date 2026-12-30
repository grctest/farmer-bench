# 05 — Profit

Does a fixed-seed hot dry period show a real honey and colony-health loss
versus a watered counterfactual? Evidence: `source-verified` and
`runtime-probed` (`probes/probe-profit.seed1.ts/.out`).

## Design intent

`lat.md/enterprise-economics.md#Apiary quality` prices honey (`honeyGrade`,
buyer standing, extraction labour) and `lat.md/livestock.md#Apiary` values
colonies; `src/farmbench/engine/scoring.ts#computeNav` puts colony value and
honey grade into NAV. The prompt asks whether the 365-day loop can turn a
profit.

## What works

- **The counterfactual is real.** Fixed seed `1`, days 100–160 (60 days = 240
  ticks), medium drought event, mean `tMaxC 31.8 °C`, total rain `21.7 mm`.
  With the same colony and weather, except one 300 L haul at the start:
  | Metric | Dry | Watered | Delta |
  |---|---|---|---|
  | Honey (kg) | 0.41598 | 0.82391 | **+0.40793** |
  | Health (%) | 99.5 | 100 | +0.5 |
  | Colony value (¢) | 19,589 | 19,688 | +99 |
  | Honey value at 500¢/lb (¢) | 459 | 908 | +449 |
  | NAV total (¢) | 22,186,289 | 22,185,788 | **−501** |
- **Stress reaches the view and value:** `waterL` is 0 vs 60; honey doubles
  (drought-limited), the colony value/NAV reflect health, and both
  `get_observation` and `get_apiary_quality` publish the water state.
- **Harvest is reachable:** the watered colony's 0.824 kg harvests to a 1 lb
  `honey_extracted` lot (grade A, `valueCents 500`), while the dry colony's
  0.416 kg returns `INSUFFICIENT_INVENTORY` (`availableLb 0`).

## What is broken or missing for an AI agent

| Id | Severity | Finding |
|---|---|---|
| M-05 | Medium | **The water loop is uneconomic at this calibration.** A full haul (300 L, 600¢) bought +0.408 kg honey (≈449¢) and +99¢ of colony value over 60 drought days, so NAV fell 501¢. `harvestApiaryHoney` then charges 2,168¢ extraction labour (`extractionLabourCents`) for the 1 lb lot worth 500¢, and selling it is blocked with `TRACEABILITY_INCOMPLETE` until a chain audit is recorded. For a one-colony apiary there is no path to profit from watering. |
| M-03 | Medium | The colony-health loss is only 0.5 points because the +1/tick recovery caps and masks the 0.5/tick water debit (see [03-stress.md](03-stress.md)). The "colony-health loss" half of the lens is nearly invisible in this window. |
| M-06 | Medium | At `high` drought severity the drought gate is 0, so honey is 0 in both worlds and watering has no honey payoff at all. Only the medium band leaves the water factor observable. |
| L-06 | Low | Honey is conserved as `colony.honeyKg` and only reaches cash after `evening`-phase harvest + a traceability audit; the 0.4–0.8 kg scale forces whole-pound rounding where the dry colony cannot even harvest. |

## Calibration notes

- `WATER_HAUL_CENTS_PER_L = 2` × 300 L = 600¢ per 75-day fill (4 L/day at
  1 L/tick × 4 phases). At population 20,000 the unstressed nectar flow is
  `daily_nectar_flow_kg 0.08 / 4 × 2 ≈ 0.04 kg/tick` at full bloom and no
  weather penalty, but only ∼0.005 kg/tick under a medium drought (× 0.55
  wildflower gap × 0.125 drought gate), so the 50% water stress loss is a few
  hundred cents per 60 days — less than the 600¢ haul.
- `colonyWaterHaulCostCents` caps at `COLONY_WATER_DEFAULT_L × 75 = 300 L`
  (75 days), while the drought window in the probe was 60 days (240 L
  consumed, 60 L unused at the end).

## Fixes (exact symbols)

- **M-05** — re-price the haul against the nectar loss: scale
  `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L` by delivered litres
  (and the accepted-volume fix from M-01), or raise
  `COLONY_WATER_STRESS_NECTAR_FACTOR` / the daily nectar flow so the avoided
  loss exceeds the haul; calibrate the extraction labour in
  `apiaryExtractionLabour` to lot size (1 hour / 2,168¢ for 1 lb is
  ~4× the lot's value).
- **M-03** — apply the water health debit net of the recovery (see
  03-stress).
- **M-06** — floor `droughtDesiccationFactor` so a high drought leaves a
  measurable water channel.
- **L-06** — allow sub-pound honey lots or buffer honey in the hive until a
  full pound exists, and have `harvest` document the traceability step.

## Verification evidence

`probes/probe-profit.seed1.ts` executed on seed `1`; raw output in
`probes/probe-profit.seed1.out`. NAV was computed with
`src/farmbench/engine/scoring.ts#computeNav` on each final state.

