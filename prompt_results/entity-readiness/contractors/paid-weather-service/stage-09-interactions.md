# Stage 9: Interaction with fields, herds, machines and staff — paid weather service

**Stage verdict: Fully functional.** Advice touches work-window observations, sensors, cash and owner-hours; it does not mutate weather or biology.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Mutation scope | `src/farmbench/tools/registry/info-advice.ts:557-581` | source-verified | only `infoNetwork`, `ledger`, `finance.cashCents`, wellbeing hours |
| No weather mutation | `src/farmbench/tools/registry/info-advice.ts:101-151,482-511` | source-verified | weather is read from `dailyWeather`/`workWindowGate`; nothing writes it |
| Machine capacity independent | `src/farmbench/tools/registry/info-advice.ts:387-398` | source-verified | only the 16-hour owner cap |

## Complete end-to-end trace

- Mutation: fidelity chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, flags)` (`:430-454`) → `adviceObservation` (`:482-487`); fee via `postLedgerEntry` (`:512-531`); cash from `accountBalanceCents(ledger,'cash')` (`:551`); `chargeAdviceHours` (`:545-555`); persisted `AdviceRead` + `adviceRequestKeys`/`pendingAdviceRequests` (`:557-581`).
- Work orders consume the engine's own gate, not the stored forecast (PW-01).

## Findings at this stage

No separate defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
