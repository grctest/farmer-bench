# Stage 4 — Cold snap

**Question:** does a freeze burst an un-winterised system (`burstPipeOutcome` + agronomy coldSnap wiring)?

## What works

- The nightly branch in `agronomy-field-weather.ts:158-199` checks `hasIrrigationSystem`, computes `winterisationStatus` and `burstPipeOutcome`, and emits a `BURST_PIPE` notice once per field-year via a deterministic `NOTICE-BURST-PIPE-<field>-<year>` id (`:183-197`). It pushes a `burstRepairs` record.
- `burstPipeOutcome` (`src/farmbench/engine/water-rights.ts:614-633`) is a deterministic AND of `!winterised && overdue && coldSnap`, returning `repairCostCents` and (with clock context) a `burstUntilDay = now + BURST_REPAIR_WINDOW_DAYS` (21 days, `:567`). `coldSnap = frost || localWeather.tMinC < 0` (`agronomy-field-weather.ts:178-182`), and seasonal tMin after day 280 is well below zero, so neglect reliably bursts.
- `pipeBurstIrrigationGate` (`water-rights.ts:694-708`) and `checkIrrigationFeasibility` (`:918-928`) are wired so that *if* a stamp existed, irrigation would be refused with `PIPE_BURST_ACTIVE` and `enablingTool: 'repair_burst_pipe'`.

## What is broken / missing for an agent

- **The burst stamp is never persisted.** `applyBurstToField` (`water-rights.ts:646-655`) is the only writer of `burstUntilDay`, and it has no production caller (a source-wide search finds no call outside its definition). The live agronomy tick pushes only `burstRepairs` for costing (`agronomy.ts:1267-1275`) and never calls `applyBurstToField`. Consequently `burstActive` is always false and the physical gate never fires — see stage 6 (F-50-01).
- The tool descriptions still say "seeded burst-pipe/pump failure", while the trigger is deterministic weather/status logic with no dedicated RNG stream. The agent's risk model is misled.

## How to fix

Call `applyBurstToField(field, burst)` in `settleFieldWeatherAndSoil` when `burst.failed`, writing `burstUntilDay` into the field returned to agronomy; reword the "seeded" language to the exact deterministic rule; surface `forecastMinC`/`freezeRiskTonight` (already in observation, `observe-views.ts:1135-1136`) in the burst notice.

**Docs:** `lat.md/land-water.md#Irrigation hazards and frost`, `lat.md/weather.md#Field weather`, `lat.md/simulation.md#Determinism`.
