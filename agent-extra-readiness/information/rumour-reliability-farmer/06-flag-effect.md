# Stage 6 — Flag effect

## Question

Does `knowledgeFlagReduction` change a real risk rate or decision, or is it export-only with no live consumer?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` says `knowledgeFlagReduction` "prices what better information removes". The helper's own comment calls it the "Published risk reduction granted by a knowledge flag, as a fraction" and `adjustedRiskRate` "Applies every knowledge flag the agent holds to a base risk rate" (`src/farmbench/engine/info-network.ts:475-505`). The `attend_event` tool description repeats that the flag "reduces the relevant risk rate" (`info-events.ts:31-32`).

## What works

- The math exists and is correct in isolation. `KNOWLEDGE_FLAG_REDUCTION` (`info-network.ts:476-482`) publishes 0.15 resistance_management_workshop, 0.25 grain_rescue_training, 0.10 pesticide_licence, 0.05 cdl_renewal, 0.12 financial_management_course. `knowledgeFlagReduction` validates ids and throws on unknown flags; `adjustedRiskRate` multiplies `(1 - reduction)` per held flag and rejects non-finite/negative base rates.
- The probe confirmed the intended effect when the function is called directly: `adjustedRiskRate(0.2, ['grain_rescue_training']) = 0.15` versus `adjustedRiskRate(0.2, []) = 0.2`, with `knowledgeFlagReduction('grain_rescue_training') = 0.25`.

## What is broken or missing for an AI agent

- **Neither function has a single production caller.** Whole-repo grep for `adjustedRiskRate|knowledgeFlagReduction` finds only: the definitions in `info-network.ts:485,494`; `adjustedRiskRate`'s internal call to `knowledgeFlagReduction` at `info-network.ts:502`; re-exports at `src/farmbench/public/engine.ts:267,587` and `src/farmbench/public/engine-misc.ts:81,87`; and one unit test (`tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:17-21,428-440,467`). There is no call from an engine system, tool handler, scheduler, settlement, scoring or CLI path. The suspected dead/advisory seam in the audit prompt is confirmed.
- **The stored flag has no read-side consumer either.** `knowledgeFlags` is written by `attend_event` and echoed by two status tools, never read by a decision path (stage 5). So even a manually computed `adjustedRiskRate` could not be fed from live state without new wiring.
- **Plausible risk paths are all untouched.** The natural consumers named in the docs exist but take no flags: `resistanceFactorAfterSpray` (`src/farmbench/engine/application-constraints.ts:1307`), `cdlGateForHaul` (`src/farmbench/engine/task-assignments.ts:274`), `safetyIncidentRate` (`src/farmbench/engine/safety-system.ts:6`) and harvest grading/loss (`src/farmbench/engine/harvest.ts#harvestGrade:80`). None references `infoNetwork` or `knowledgeFlags`.
- **The promise is false to the agent.** `attend_event` charges a real fee (probe −6000 cents) and hours for a flag whose only effect is echoing back in `get_info_network`. A tool-calling agent that believes the published description will overpay for a cosmetic label; a benchmark that scores profit will correctly learn to ignore it.

## Fix

1. Choose a live consumer per flag and call `adjustedRiskRate` from state-derived flags: e.g. pass `infoNetwork.knowledgeFlags` into `resistanceFactorAfterSpray` for `resistance_management_workshop`, into `cdlGateForHaul`/haul risk for `cdl_renewal`, into `safetyIncidentRate` or the spray-label gate for `pesticide_licence`, and into harvest-loss settlement for `grain_rescue_training`. Use `readInfo(state).knowledgeFlags ?? []` as the single source.
2. Record the before/after rate in the tool result and in an `operationsLog`/event record so settlement evidence shows the flag changed an outcome, not just a status field.
3. If wiring is deferred, change the `attend_event` description and `lat.md/information-programs.md#Advice and rumours` to say flags are advisory-only, and add `adjustedRiskRate`/`knowledgeFlagReduction` to the unused-exports baseline so the dead seam is explicit rather than implied by a promise.

## Evidence citations

`src/farmbench/engine/info-network.ts#KNOWLEDGE_FLAG_REDUCTION:476`, `#knowledgeFlagReduction:485`, `#adjustedRiskRate:494-505`, `:502`; `src/farmbench/public/engine.ts:267,587`, `src/farmbench/public/engine-misc.ts:81,87`; `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts:428-440`; `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1307`, `src/farmbench/engine/task-assignments.ts#cdlGateForHaul:274`, `src/farmbench/engine/safety-system.ts#safetyIncidentRate:6`, `src/farmbench/engine/harvest.ts#harvestGrade:80`; caller-chain greps in [README.md](README.md) and probe `evidence/probe.out.json` (`eventAttendance.flagReduction`, `adjustedRiskRateBase02`); `lat.md/information-programs.md#Advice and rumours`.
