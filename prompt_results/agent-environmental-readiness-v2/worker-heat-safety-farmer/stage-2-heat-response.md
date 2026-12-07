# Stage 2 - Heat response

Question: does a live daily maximum above 32 °C raise `heatInjuryFactor` and feed `safetyIncidentRate`?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Threshold published | Yes, 32 °C | `src/farmbench/engine/safety-system.ts:70` | source-verified |
| Factor formula | `1 + max(0, tMax - 32) * 0.08` | `src/farmbench/engine/safety-system.ts:73-76` | source-verified |
| Live weather consumed | Yes, Night `weatherForStateRead` at `clock.day` | `src/farmbench/engine/labor-system.ts:789-798` | source-verified |
| Factor feeds incident rate | Yes, multiplied into `safetyIncidentRate` | `src/farmbench/engine/labor-system.ts:253-255` | source-verified |
| Rate formula | `base * certDiscount * (1 + fatigue/100) * ppeClamp` | `src/farmbench/engine/safety-system.ts:7-18` | source-verified |
| Heat affects the ergonomic roll | No | `src/farmbench/engine/labor-system.ts:231-250` | source-verified |
| Heat requires 8+ hours | Yes, the heat-scaled roll is after the `< 8` return | `src/farmbench/engine/labor-system.ts:252` | source-verified |
| Magnitude at 38 °C | factor 1.48; base 0.0002 -> ~0.0003 worker-night | arithmetic on the constants above | source-verified (arithmetic) |
| Expected incidents in a hot week | ~0.006 for 3 workers x 7 nights | arithmetic | source-verified (arithmetic) |

## Per-stage trace

- **Tool / schema:** no direct tool; heat scales the automatic roll.
- **Registration / availability:** labor system (`src/farmbench/engine/systems.ts:204`).
- **Handler:** `rollInjury` (`src/farmbench/engine/labor-system.ts:212-276`).
- **Engine mutation:** writes `worker.injury`, increments `injuries`, pushes a `WORKER_INJURY` notice (`:811-834`).
- **Scheduler / Night caller:** the worker loop in `createLaborSystem` at Night (`:799-810`).
- **Persisted state / invariants:** `WorkerInjuryState` on the worker; `labour.injuries` in the last-update record (`src/farmbench/engine/state/types.ts:292-294`).
- **Observation / alert:** notice; comp claim posted (`labor-system.ts:986-1033`); status `heatFactor` (`observe.ts:1476`).
- **Ledger / NAV:** workers-comp claim debits `insurance`, credits `cash` (`labor-system.ts:1001-1016`).
- **Source symbol:** `heatInjuryFactor` (`safety-system.ts:73`), `safetyIncidentRate` (`:7`), `rollInjury` (`labor-system.ts:212`).
- **Evidence class:** source-verified; runtime not re-probed.

## What works

Heat genuinely raises the injury probability on hot nights for long-shift hands, and a resulting injury posts a real workers-comp cash cost. The factor is state-derived from live weather, not caller input.

## What is broken or missing

1. **Effect size is near-unobservable.** At 38 °C the factor is 1.48 on a 0.0002 base rate; a five-worker hot week expects on the order of 0.02 incidents. The agent will almost never see heat produce an event, so it cannot learn to mitigate from experience.
2. **Heat bypasses the strain path.** Ergonomic injuries (the more likely event at 0.0003+ per worker-night) ignore heat entirely (`labor-system.ts:231-250`), even though heat and repetitive work compound in reality.
3. **Injury kind is not heat-linked.** `heat_stress` is picked by `day % kinds.length` (`:264-270`), so a hot day does not preferentially produce a heat-stress record; the kind is decorative relative to the hazard.
4. **Regional weather only.** `weatherForStateRead` does not apply the field microclimate, so a frost-pocket field and a ridge field share the heat factor.

## Fixes

- Calibrate the heat coefficient so a sustained heat wave produces a demonstrable, bounded increase (or expose an "expected incidents" readout so the agent can see the risk even when no event fires).
- Add the heat factor to `ergonomicInjuryRate` (or to its hours term) so heat and strain compound.
- Select the injury kind from the dominant hazard (heat when `heatFactor > 1` and the roll came from the heat-scaled branch) rather than from the day index.
- Feed the field's `FieldWeatherProfile` through `weatherForField` before computing `tMaxC`.
