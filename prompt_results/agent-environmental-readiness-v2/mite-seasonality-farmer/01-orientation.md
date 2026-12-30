# 01 — Orientation: can the agent see mite load, season and treatment windows?

## What the design says

`lat.md/livestock.md` (Apiary, shared apiary gates) describes an apiary whose
colony state is projected to the agent through the observation surface and
`get_apiary_quality`: colony health/population/honey, the winter-risk band
from `deriveWinterRisk`, the split gate, and the Varroa treatment guard. The
`lat.md/weather.md` and `lat.md/environmental-systems.md` docs describe the
same seasonal weather that drives Varroa growth and the environmental readiness
alerts.

## What the code does (source-verified)

- `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:5509`) is the
  aggregate observation entry point. The apiary portion is built by
  `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` (`:6674`).
- Each apiary block publishes `miteLevel` (`:6739`), `varroaSeasonFactor`
  (`:6788`), `winterRisk`, and `miteDynamics` (`:6853`) with
  `accumulatedMiteGrowth`, `predictedThresholdDay`, `treatmentWindowOpen` and
  `withdrawalUntilTick`.
- `src/farmbench/engine/bees.ts#apiaryAlerts` (`:943`) emits
  `apiary:mite:<colony>` (`:989`) whenever `miteLevel > 0.1`, with
  `severity: 'high'` when the load passes `WINTER_RISK_MITE_THRESHOLD` (0.25)
  or when the season factor ≥ 0.7 and load > 0.2, plus
  `requires: 'manage_bees action:treat with a mite-treatment dose'` and
  `enablingTool: 'manage_bees action=treat'`.
- `src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard` (`:23`)
  (`order: 41`) is registered and returns `miteLevel`, `healthPct`, `honeyKg`,
  `supersOn`, `condemns`, `inWithdrawal`, `withdrawalDaysRemaining`,
  `honeySaleBlocked`, `standingHit` and an `enablingTool`.
- `src/farmbench/tools/registry/foundation.ts#get_apiary_quality` (`:200`)
  publishes the per-colony block with `varroaSeasonFactor` (`:944`) and
  `miteDynamics` (`:928`).

## Runtime probe (seed 1)

At day 240, one established untreated colony:

```json
{"miteLevel":0.5918,"varroaSeasonFactor":0.632,"winterRisk":"medium",
 "miteDynamics":{"accumulatedMiteGrowth":0,"predictedThresholdDay":null,
 "treatmentWindowOpen":true,"withdrawalUntilTick":null}}
```

- `get_observation` returned the `apiary:mite:B-001` alert with
  `severity: "high"`, message "mite load 59% in a 63% brood season: treat
  before the 50% damage gate", and `enablingTool: "manage_bees action=treat"`.
- `get_apiary_quality` at the same state reported `varroaSeasonFactor: 0.553`
  (temperature-adjusted) vs `0.632` in the observation (no temperature term).
- `get_bee_treatment_guard` returned `condemns: true`, `inWithdrawal: false`,
  `withdrawalDaysRemaining: 0`, `honeySaleBlocked: false`, `standingHit: 5`.

**Verdict: exposed and usable.** The agent can see mite load, the season
factor, honey on the hive, the withdrawal clock and the treatment guard before
damage.

## What is broken or missing for an AI agent

1. `miteDynamics.predictedThresholdDay` is hard-coded `null` in both
   `observe-views.ts:6855` and `foundation.ts:928`. The UI already renders the
   field (`src/_astro/src/components/game/apiary-desk.tsx:245`), so the agent
   has no forward estimate of when the colony will cross the 50% damage gate.
2. The observation's `varroaSeasonFactor` omits the temperature term
   (`observe-views.ts:6788`) while `get_apiary_quality` includes it
   (`foundation.ts:944`): 0.632 vs 0.553 at the same state/day.
3. `miteDynamics.treatmentWindowOpen` uses `WINTER_RISK_MITE_THRESHOLD` (0.25)
   in `observe-views.ts:6857` and a literal `0.3` in `foundation.ts:929`.
4. The mite alert onset threshold is fixed at ~10% year-round
   (`bees.ts:983`): `miteWatchLevel = MITE_HEALTH_DEBIT_THRESHOLD / 5`. In
   winter it fires on a load the seasonal curve will not grow; the severity
   term is seasonal, the onset threshold is not.

## Fixes

- Compute `predictedThresholdDay` from the same `varroaSeasonFactor` curve and
  `daily_mite_growth`/`MITE_SEASONAL_GAIN` used by the tick, returning null
  only when the growth rate is zero or already past the gate.
- Pass `weatherView.tMaxC` into `varroaSeasonFactor` at `observe-views.ts:6788`
  and, if seeded weather is available, in `apiaryAlerts` (`bees.ts:982`).
- Replace the literal `0.3` in `foundation.ts:929` with the shared constant.
- Scale the alert onset with the season factor (e.g. a lower winter watch
  threshold) or publish the projected day instead of a fixed 10% trigger.
