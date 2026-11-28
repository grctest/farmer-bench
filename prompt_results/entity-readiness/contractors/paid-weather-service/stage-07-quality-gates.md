# Stage 7: Service quality and gates — paid weather service

**Stage verdict: Partially functional.** Accuracy/bias and every multiplier are applied to the read, but alerts never gate work orders.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Draw + multipliers | `src/farmbench/engine/info-network.ts#adviceObservation:315-354` | source-verified | poor accuracy roll degrades value and widens band; low sensor multiplier narrows it less |
| Alert fields | `src/farmbench/tools/registry/info-advice.ts:107-151,624` | source-verified | `storm`, `workWindowCode`, `frostGate`, `frostQualityRisk`, `heatRisk` published as `topicData` |
| No work consumer | `src/farmbench/tools/registry/info-advice.ts:532-543` | source-verified | no work-order tool accepts a weather `signalRef` |

## Complete end-to-end trace

- A false forecast has a defined consequence only as a misleading observation: the engine storm/frost gate is unchanged.
- Heat index uses `ADVICE_HEAT_TRIGGER_C=32` (`info-advice.ts:85-124`).

## Findings at this stage

PW-01/PW-04 apply here.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
