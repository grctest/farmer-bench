# 02 — Draw

Does `consumeColonyWater` debit the documented litres per tick from persisted
colony state? Evidence: `source-verified` and `runtime-probed`
(`probes/probe-draw.seed1.ts/.out`).

## Design intent

`lat.md/livestock.md#Apiary` ties the apiary tick to
`src/farmbench/engine/bees.ts#createApiarySystem`; the prompt names
`consumeColonyWater` and `COLONY_WATER_L_PER_TICK` as the draw authority.
`lat.md/weather.md#Daily weather` expects heat/drought to matter somewhere in
the water lens.

## What works

- **`src/farmbench/engine/bees.ts#consumeColonyWater` is a live resource
  draw.** It reads `colony.waterL ?? COLONY_WATER_DEFAULT_L`, draws
  `min(reserve, COLONY_WATER_L_PER_TICK)` (1 L), writes the remainder, and
  marks the colony stressed when `drawn < 1` with
  `COLONY_WATER_STRESS_NECTAR_FACTOR = 0.5` and
  `COLONY_WATER_STRESS_HEALTH_PER_TICK = 0.5`.
- **The tick persists the result.** `createApiarySystem` calls
  `consumeColonyWater(entry.colony)` every tick (line 1398) and writes the
  returned `waterL` back into the returned apiary entry (the
  `colony = updateColony({ ...entry.colony, waterL: water.waterL }, ...)`
  path), so the next tick and every readout see the reduced reserve.
- **Probed trace (`end_phase` through the dispatcher):**
  - `established`: persisted `waterL` is `undefined` (readout reports the
    default 4 L).
  - tick 1: persisted `waterL` 3; tick 2: 2; tick 4: 0 (evening→morning
    crosses two phases).
  - Pure helper check: reserve 4 → 3 (unstressed), reserve 1 → 0
    (unstressed), reserve 0 → 0 (`stressed: true`, `nectarFactor 0.5`,
    `healthLoss 0.5`).
- **The draw is per colony, per tick, before nectar production**, so an empty
  reserve halves that tick's nectar immediately.

## What is broken or missing for an AI agent

| Id | Severity | Finding |
|---|---|---|
| H-01 | Medium-High | The draw is a flat constant: `COLONY_WATER_L_PER_TICK = 1` regardless of colony population (a 20,000-bee and an 80,000-bee colony drink the same), temperature or drought severity. No size/heat/drought term exists anywhere in `consumeColonyWater`; the published `waterDrawLPerDay` is also the constant `1 × PHASES_PER_DAY` (`observe-views.ts`). The prompt's expected heat/drought coupling is absent. |
| L-03 | Low | Stress lags depletion: `stressed = drawn < COLONY_WATER_L_PER_TICK` means the tick that spends the last litre (1 → 0) is **not** stressed; stress begins only the next tick at reserve 0. A colony at `waterL 1` is reported `waterStressed: false` (`colonyWaterObservation` uses the same `< 1` rule). |
| L-02 | Low | A new colony is established with no persisted `waterL` field; the 4 L default is implicit until the first tick writes it. |

## Fixes (exact symbols)

- **H-01** — replace the constant draw in
  `src/farmbench/engine/bees.ts#consumeColonyWater` with a bounded function of
  `colony.population`, the resolved `tMaxC` and `droughtSeverity` (both are
  already available to `createApiarySystem` above the call at line 1398), e.g.
  `COLONY_WATER_L_PER_TICK * clamp(population / startingPopulation, 0.5, 2) * (1 + heatTerm + droughtTerm)`,
  and derive `waterDrawLPerDay` in `observe-views.ts` from the same helper.
  Publish the helper as a named symbol so the readout cannot drift.
- **L-03** — define stress from the *post-draw* reserve (`waterL - drawn < 1`)
  or from a threshold on `waterL` before the draw so `waterStressed` matches
  the tick's consequence.
- **L-02** — seed `waterL: COLONY_WATER_DEFAULT_L` when
  `manage_bees action=establish` builds the colony.

## Verification evidence

`probes/probe-draw.seed1.ts` executed against seed `1`; raw output in
`probes/probe-draw.seed1.out`. Values are repeated in [README.md](README.md).

