# 03 — Stress

Does a dry colony lose health and nectar gain through the published stress
factor while forage is in dearth? Evidence: `source-verified` and
`runtime-probed` (`probes/probe-stress.seed1.ts/.out`).

## Design intent

`lat.md/livestock.md#Apiary` and `src/farmbench/engine/apiary-quality.ts`
define the dearth floor (`FORAGE_DEARTH_FLOOR = 0.3`) and the drought
desiccation factor; `src/farmbench/engine/apiary-gates.ts` publishes the
dearth grace (`FORAGE_DEARTH_GRACE_TICKS = 28`) and its health debit
(`0.25`/tick). The prompt expects a dry colony to lose health and nectar gain
while forage is in dearth.

## What works

- **Nectar stress is live and halving.** `createApiarySystem` multiplies the
  tick's nectar flow by `water.nectarFactor` (`src/farmbench/engine/bees.ts`,
  the `((rules.daily_nectar_flow_kg * ... ) / 4) * water.nectarFactor`
  expression). Probe (12 ticks, day 100–103, medium drought): dry honey
  `0.03059 kg` vs watered `0.04552 kg` — the 4 starting litres cover 4 ticks,
  the remaining 8 stress ticks yield half = `8/12 = 0.67×`. Over 40 ticks the
  ratio is `0.086/0.161 = 0.535` (36/40 ticks stressed).
- **Health debit is applied.** When `water.healthLoss > 0`,
  `createApiarySystem` subtracts 0.5 from `colony.healthPct` after
  `updateColony` (bees.ts line 1449–1453). Probe 12-tick: dry `88` vs watered
  `92` — a difference of 4 = 8 stressed ticks × 0.5.
- **Forage dearth responds to drought.** `forageDearth` is true inside the
  nectar season when `droughtSeverity >= DROUGHT_DEARTH_SEVERITY (0.6)` or the
  bloom multiplier is at `FORAGE_DEARTH_FLOOR`; after 28 ticks the colony
  takes `FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)` health debit
  and a small population loss. Probe 40 ticks: `forageDearthTicks 40`,
  `forageDearth: true`.

## What is broken or missing for an AI agent

| Id | Severity | Finding |
|---|---|---|
| M-03 | Medium | The water health debit is masked by `updateColony`'s blanket `+1` health/tick whenever mite load is at or below `MITE_HEALTH_DEBIT_THRESHOLD` (0.5). Net effect for a healthy colony is `+0.5` health/tick while dry; the probe shows health **rising** from 80 to 88 (dry) / 92 (watered) and ending 99.5 vs 100 in the 60-day window. A dry colony therefore never actually loses health unless mite load is already > 0.5. |
| M-06 | Medium | A high-severity drought (severity 1.0) makes `droughtDesiccationFactor` zero (`max(0, 1 - 1.25 × severity)`), so `forageIndex = 0` and honey is zero for every colony. The water nectar factor (0.5) is unobservable during the worst drought, so the two lenses cannot jointly show a difference. |
| L-03 | Low | Because stress begins only after the reserve is already empty (see 02-draw), a 4 L colony has one free tick before the 0.5 penalty applies. |

## Fixes (exact symbols)

- **M-03** — in `src/farmbench/engine/bees.ts#createApiarySystem`, suppress the
  `updateColony` recovery (or apply the water debit before the recovery) while
  `water.stressed` is true, or cap the net recovery below zero when stressed.
  Alternatively move the water health term inside `updateColony` so one
  authority owns the health transition.
- **M-06** — floor the desiccation factor in
  `src/farmbench/engine/apiary-quality.ts#droughtDesiccationFactor` (for
  example `Math.max(0.1, ...)`) or let a hydrated colony partly offset it in
  the apiary tick, so the water contract stays observable under a high drought.
- **L-03** — see the 02-draw fix (`stressed` from post-draw reserve).

## Verification evidence

`probes/probe-stress.seed1.ts` runs six counterfactual cases on seed `1`
(12-tick stressed / no-drought and 40-tick stressed, each dry vs watered),
using `createApiarySystem` + `runTick` for the full apiary tick. Raw output:
`probes/probe-stress.seed1.out`.

