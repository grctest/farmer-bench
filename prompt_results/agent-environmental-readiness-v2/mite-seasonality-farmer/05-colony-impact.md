# 05 — Colony impact: do uncontrolled mites weaken colonies, honey and winter loss?

## What the design says

`lat.md/livestock.md` (Apiary) documents the miticide damage gate
(`MITE_HEALTH_DEBIT_THRESHOLD = 0.5`) and the calibrated winter-loss curve
(`apiaryWinterSurvivors`). `lat.md/environmental-systems.md` states that
apiary settlement applies calibrated winter loss and seasonal Varroa growth.

## What the code does (source-verified)

- `src/farmbench/engine/bees.ts#updateColony` (`:428`):
  - honey accrual = `nectarFlow * (population / 10000) * (healthPct / 100) * forageWeather`;
  - health: above `MITE_HEALTH_DEBIT_THRESHOLD` it subtracts
    `MITE_HEALTH_DEBIT_PER_TICK = 0.5` per phase; at or below it, recovers
    `+1` (`:452-456`).
- `createApiarySystem` (`:1153`) applies the same mite growth to every colony
  and calls `settleApiaryWinterAndStorage`, which uses the calibrated winter
  survival curve in `src/farmbench/engine/calibrated-livestock.ts`
  (`apiaryWinterSurvivors`, `winterLossFraction`).
- `deriveWinterRisk` (`bees.ts:341`) adds mite risk when `miteLevel > 0.25`
  and feeds the publication to `get_observation` / `get_apiary_quality`.
- Hive value is recomputed every tick as
  `hive_value_cents * (population / starting_population) * (healthPct / 100)`
  (`bees.ts:1656`), so mite-driven health and winter loss feed NAV directly.

## Runtime probe (seed 1)

| Scenario | Day-240 health | Day-240 mite | Day-240 honey | Day-365 health | Day-365 population | Year-end hive value |
|---|---:|---:|---:|---:|---:|---:|
| Untreated | 33.5 | 0.592 | 6.03 kg | 0.0 | 3383–5637 | 0 |
| Forced treat day 151 (after day-150 harvest) | 99.5 | 0.171 | 3.02 kg | 32.5 | 3454 | 1403 |
| Treated day 30 | 99.5 | 0.426 | 6.17 kg | 31.6 | 4003 | 1581 |
| Forced treat day 190 (after day-189 harvest) | n/a (harvest blocked) | n/a | 1.87 kg at day 240 | 38.3 | 4055 | 1940 |

The untreated colony is `99.5` health while mite load sits below 0.5, then
loses 2 health/day after ~day 222, hits `0` by day 270, and its year-end hive
value is 0 with one spring survivor. Treated colonies keep full health through
the nectar season and retain a positive hive value.

**Verdict: live and consequential.** Mites are not cosmetic: neglect costs the
colony asset, and the damage gate is published in both the tick and the
advisory.

## What works

- Health debit, recovery, honey accrual, hive value and winter survival are
  all driven by the persisted `miteLevel`.
- Repeated treatments are gated: a second dose during withdrawal is rejected
  (`VALIDATION_ERROR`), and the withdrawal clock is visible.

## What is broken or missing for an AI agent

1. The untreated seed-1 year still produced **6.03 kg of honey by day 240**
   before health collapsed (because honey accrues while load is below 0.5),
   so a harvest timed at day 240 still captures most of the flow. The damage
   gate is late relative to the harvest; the incentive to treat is carried by
   hive value and winter survival, not by lost honey yield inside one year.
2. Winter-feed and starvation health losses compound with mite damage, so the
   observed year-end health separation in an unfed probe is partly
   starvation-driven. This is a calibration observation, not a defect.
3. `deriveWinterRisk` shows `medium` at day 240 for the untreated colony even
   with mite 0.59, because the band only scores feed-dearth, mite (>0.25) and
   spring-survivor signals as three binary flags (`bees.ts:341-351`); it does
   not scale with load or season, so it under-describes a near-terminal colony.

## Fixes

- If the lens should reward treatment inside the same harvest year, tie a
  larger share of daily honey gain to the damage gate, or move the damage
  threshold earlier; otherwise document that mite economics is a multi-season
  asset/winter-survival play.
- Rich `deriveWinterRisk` with the projected threshold or a load-scaled score.
