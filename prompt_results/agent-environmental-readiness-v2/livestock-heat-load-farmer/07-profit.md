# 07 — Profit

**Stage question:** does a fixed-seed 365-day year reward heat mitigation and punish unmitigated heat through lost gains, milk and calves — or is cooling cosmetic?

## Answer: it is not cosmetic

A fixed-seed (`seed 1`) 365-day probe through the live livestock system, with a fully-managed 20-head dairy herd (complete TMR, a capable bulk-tank cooler at `capacityCPerTick: 10`, feed/water topped up daily and milking sessions recorded daily, so the only treatment difference is heat mitigation), produced:

| Arm | Hot days (≥32 °C) | End head | End health / condition | Output units | Hot-day output | `HERD_ATTRITION` notices |
|---|---:|---:|---|---:|---:|---:|
| Unmitigated (open) | 27 | 0 / 20 | 0 / 1 | 326,136 | 35,084 | 45 |
| Field shelter + 16 h airflow | 27 | 18 / 20 | 100 / 5 | 384,747 | 41,543 | 13 |
| Barn + 16 h airflow (`$64,000` combined) | 27 | 18 / 20 | 100 / 5 | 387,056 | 41,565 | 13 |

- The mitigated arms produced **+18.0%** (shelter) and **+18.7%** (barn) more output over the year, finished with 18 surviving head instead of 0, and stayed at health 100 and condition 5.
- The mitigation cost is well below the value preserved: the barn + airflow bundle costs `64,000` cents against a surviving herd of 18 × `100,000` cents book value (and the output difference alone is ~61,000 units).
- `runtime-probed`: `probe-livestock-full`; design references: `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/scoring.md` (NAV), `lat.md/nutrient-herd-detail.md`.

## What works

- **Heat is a real production and survival input.** `thermalFactor` reaches `gainMultiplier`, `yieldMultiplier`, `productUnitsPerHead`, health, condition and mortality on the Night tick (see [03-intake-ration-response.md](03-intake-ration-response.md) and [06-hazards.md](06-hazards.md)).
- **Shelter/cooling actions are reachable and priced.** `manage_livestock action=shelter` and `action=microclimate airflowHours` mutate state and post cash. `runtime-probed` (see [04-shelter-mitigation.md](04-shelter-mitigation.md)).
- **The reward scales with the mitigation ladder** in the health/mortality and intake legs, and the measured 365-day arm difference is large.

## Broken or missing for an AI agent

1. **High: the published `livestock-heat-load-farmer` evidence lane does not test heat.** `COUNTERFACTUAL_SPECS` defines `herdLens('livestock-heat-load-farmer', 'herd health + value', HEALTHY, WEAK, ['cooled', 'heat-stressed'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:911-914`). `HEALTHY`/`WEAK` patch only `healthPct`, `valueCents` and `feedReserveValueCents` (`:767-776`); no `shelterKind`, `ventilationAirflowHours`, tMax, or hot-day horizon is applied, and `lensSpec` has no `horizonDays`, so `runLensCounterfactual` defaults to 1 day (`scenario-library.ts:896-903`). The same pattern applies to `thermal-index-early-warning-farmer` (`:1094-1098`). The official "heat-load" lens is therefore a generic health/value proxy, not proof that cooling pays.
2. **High: the default starting layer flock double-pays the heat penalty** (see [03-intake-ration-response.md](03-intake-ration-response.md)). A benchmark farmer who starts from the default farm and buys a shelter sees less than the intended case because the unmanaged layer is already charged `0.49x`; feeding it a ration silently removes half the penalty.
3. **Medium: the heat warnings that would let a manager avoid the loss are late/species-gated** (see [06-hazards.md](06-hazards.md)). With forecast noise skipping day-95/day-158 warnings, even a well-managed agent can take a surprise loss.
4. **Medium: no cooling operating-cost or capacity tradeoff.** `ventilationAirflowHours` is a one-time `$4,000` switch that persists forever; there is no daily fan cost or capacity/outage failure, so the "cooling" branch has almost no economic decision after day 1.
5. **No farm-level profit readout for heat.** The agent can see `HERD_ATTRITION` and herd value, but no `heatLossCents`/`heatSavedCents` breakdown in `get_nav_breakdown`; the reward is only visible through end-of-year NAV and the suppressed yield.

## How to fix

- **Replace the proxy lens with a real heat counterfactual** in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS`: set `shelterKind: 'barn'` vs `'open'` (and optionally `ventilationAirflowHours: 16` vs `0`) on a hot-day seed and run at least the hot season (`horizonDays` ≥ 30, ideally 365). Keep the same metric (`nav`).
- **Fix the unmanaged-layer double count** in `livestock-tick.ts` (see findings F1); this is the largest distortion of the default-farm profit result.
- **Add a heat-cost line** to the herd/profit reporting (e.g. `estimatedHeatLossCents`, `heatSavedCents` vs an open counterfactual) so an agent can reason about the ROI of a `$60,000` barn without waiting for year-end.
- **Give cooling an operating cost** (per-day fan hours or season re-post) if the benchmark is meant to test a continuing heat-mitigation budget rather than a one-time capital choice.

## Evidence

- `runtime-probed`: `probe-livestock-full` (seed 1, 365 days, separate arms, full TMR, working cooler, daily feed/water top-up; unmitigated 0 head / 326,136 units, barn+airflow 18 head / 387,056 units, shelter+airflow 18 head / 384,747 units).
- `source-verified`: `src/farmbench/runner/lifecycle-drivers-environmental.ts:767-776`, `:911-914`, `:1094-1098`; `src/farmbench/runner/scenario-library.ts:896-935`; `src/farmbench/engine/livestock-tick.ts:869-947`.
- Design recall: `lat.md/scoring.md`, `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md#Environmental readiness integration`.

