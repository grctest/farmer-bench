# Stage 9: Interaction with fields, herds, machines and staff — market analyst

**Stage verdict: Fully functional.** Advice touches information state, cash and owner-hours only; it does not silently mutate inventory or biology.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Mutation scope | `src/farmbench/tools/registry/info-advice.ts:557-581` | source-verified | only `extendedSystems.infoNetwork`, `ledger`, `finance.cashCents` and wellbeing hours change |
| No hidden labour dependency | `src/farmbench/tools/registry/info-advice.ts:387-398` | source-verified | only the 16-hour owner cap; no machine/crew capacity gate |
| Standing grounded | `src/farmbench/engine/market-advice.ts:272-281` | source-verified | buyer-reputation truth from `reputationReport`, not a caller label |

## Complete end-to-end trace

- Mutation: fidelity chain `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, flags)` (`:430-454`) → `adviceObservation` (`:482-487`); fee via `postLedgerEntry` (`:512-531`); cash from `accountBalanceCents(ledger,'cash')` (`:551`); `chargeAdviceHours` (`:545-555`); persisted `AdviceRead` + `adviceRequestKeys`/`pendingAdviceRequests` (`:557-581`).
- Fields/herds/machines are read for grounded truth or not at all; no inventory write occurs on an advice read.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
