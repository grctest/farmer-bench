# Stage 7 — Settlement diff

## Question

Does the changed decision land in cash, NAV or a different lot, yielding measurable ROI rather than net cost?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes` says NAV is the single source of truth and `scoreFarmRun` always returns holding and forced-liquidation bases; `lat.md/state-model.md#NAV views` lists a `sensors` capital bucket. `lat.md/information-programs.md#Sensors and subscriptions` frames purchases as fidelity investments. A positive ROI should appear as a decision-driven cash/NAV delta larger than the purchase price.

## What works

- Both `--seed 1` arms complete the same 365-day horizon (day 365 morning, tick 1456) with no dispatcher errors. The seeds and action scripts are identical: plant corn at day 1, order herbicide, scout, attempt a spray, advance 364 days.
- Settlement is real in both arms: cash moves from 10,000,000¢ to ~4.3–4.37M¢, five inventory lots exist at day 365, two work orders remain, and NAV falls from 26,586,000¢ to ~21.9M¢. The economy settles regardless of information spend.

## What is broken or missing for an AI agent

- **Paid information is a pure cash cost at settlement.** Control cash 4,374,542¢ vs paid 4,303,163¢ → **Δcash −71,379¢**. The four purchases account for −70,700¢; the remainder is ordinary operating variance. NAV 21,919,544¢ vs 21,892,697¢ → **ΔNAV −26,847¢**. No revenue line, yield factor or avoided cost differs because no decision differed (stage 6).
- **Lot choice is identical.** Both arms end with exactly `diesel:1000, layer-ration:2000, straw-bedding:889, spare-parts:1, herbicide-broadleaf:40` — `lotChoiceDiffers:false`. No crop lot is created in either arm (the day-1 frost-overridden planting has `seedQuality:0`), so there is no information-driven sell/hold decision to observe.
- **The trial contributes nothing at settlement.** `state.stripTrials` in the paid arm is `[{id:'TRIAL-0-1-1', status:'running', seasonsObserved:0, resultYieldPerAcre:null}]` at day 365; it never produces a settled result inside the season (stage 5).
- **NAV misprices sensor capital, masking the loss.** `sensorCapitalCents` (`src/farmbench/engine/scoring.ts#sensorCapitalCents:141-148`) sums `SENSOR_RESIDUAL_CENTS` (`:113-121`), which books the 18,000¢ rain gauge as `soil_moisture` residual **45,000¢** because `toSensorState` (`src/farmbench/tools/registry/info-records.ts:27-49`) maps `sensorId:'rain_gauge'` to `kind:'soil_moisture'`. A standalone `--seed 1` probe: cash −18,000¢, `sensors` NAV bucket 0 → 45,000¢, **total NAV +27,000¢**. The purchase creates a paper NAV gain with zero decision effect; forced-liquidation at 0.5 still leaves 22,500¢ > cost.
- **No attribution record.** Nothing in state links a cash debit to a decision changed or a settlement delta, so `get_value_of_information` cannot report realized ROI even after the year closes.

## Fix

1. Price sensor residual from the actual catalogue cost with an explicit depreciation schedule: `Math.round(SENSOR_CATALOG.find(s => s.id === sensor.sensorId).costCents * remainingLifeFraction * haircut)`, and fix `toSensorState` so `rain_gauge`/`yield_monitor` are not mislabelled `soil_moisture`. This removes the unearned +27,000¢ NAV gain.
2. Add an `infoAttribution` seam: each scouting/trial/sensor record carries `spendCents`, `decisionsInfluenced[]` (work-order ids/rates), and the realized settlement delta. Project it through `get_value_of_information` as `realizedRoiCents`.
3. Add a settlement regression test that requires a paid-fidelity A/B to produce a work-order or lot delta before counting the purchase as a successful ROI case; otherwise assert the purchase is reported as a cost.

## Evidence citations

`src/farmbench/engine/scoring.ts#SENSOR_RESIDUAL_CENTS:113-121`, `#sensorCapitalCents:141-148`, `#FORCED_LIQUIDATION_HAIRCUTS:345-357`; `src/farmbench/tools/registry/info-records.ts#toSensorState:27-49`; `--seed 1` probes `evidence/ab-season.json#settlementDiff`, `#control.terminal`, `#paid.terminal`, `evidence/nav-sensor.json`.
