# Stage 6 — Bias and conflict

## Question

Do the bias/conflict/quality helpers only adjust opinion, or do they leak a ground-truth value?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` (line 11) names `adviceBiasScore` as grading source quality and `adviceConflictDiscount` as the conflict-of-interest discount when sources disagree. `lat.md/information-programs.md#Sensors and subscriptions` (lines 13–17) says `adviceSubscriptionMultiplier` reduces uncertainty, while `lat.md/providers.md#Fidelity and perturbation` promises fidelity changes only the view.

## What works

- No leak from these helpers: `adviceBiasScore` (`:320-325`) returns `clamp(accuracy - bias)`, `adviceConflictDiscount` (`:328-331`) returns `0.9` for conflicted sources, and `adviceQualityMultiplier` (`:339-347`) folds both into a clamp. All three are pure functions of published source metadata — none reads canonical state and none returns a truth value.
- `accuracy` and `bias` are live in the actual observation path: `accuracy` sets `spread = 1 - accuracy` and `bias` shifts the value inside `adviceObservation` (`:302-305`). So the two published scalars do have a real, observable effect on the noisy read, as the docs imply.
- `attend_event` genuinely settles state: `info-events.ts:57-79` charges cash/hours and records the flag. Probe: `attendEventOk: true`, `knowledgeFlags` before `[]` → after `["grain_rescue_training"]`.

## What is broken or missing for an AI agent

- **The conflict/bias helper chain is dead in production.** Live-caller grep across `src/` and `scripts/`:
  - `adviceQualityMultiplier` — defined at `info-network.ts:339`; **no caller** except `tests/unit/engine/precision-p2-fixes.test.ts:292`.
  - `adviceBiasScore` — only caller is `adviceQualityMultiplier:341` (dead chain); re-exported publicly at `engine-misc.ts:82`.
  - `adviceConflictDiscount` — only caller is `adviceQualityMultiplier:342` (dead chain); re-exported at `engine-misc.ts:83`.
  - `get_advice` computes `fidelityMultiplier` from sensors and subscriptions only (`info-advice.ts:151-165`); it never calls any of the three. The published `conflictOfInterest` flag is therefore advisory-only: a conflicted input-seller (`crop_consultant`, `equipment_dealer`) gets exactly the same observation fidelity as a clean source with the same sensors/subscriptions.
- **Knowledge flags do not reduce risk.** `knowledgeFlagReduction` (`:485-491`) and `adjustedRiskRate` (`:494-505`) are only called by each other and by tests (`contractor-transaction-wellbeing-network.test.ts:431-440`), and both are re-exported publicly. `knowledgeFlags` are read in production only for de-duplication (`info-events.ts:50`) and display (`info-economy.ts:132`). The `attend_event` description — "grants a permanent knowledge flag that reduces the relevant risk rate" — is not fulfilled by any live caller. This is an advisory seam, not a leak.
- These are *documented* helpers with no caller, exactly the class of defect the audit brief says to record.

## Fix

1. Wire `adviceQualityMultiplier(source.id)` into the `fidelityMultiplier` product at `src/farmbench/tools/registry/info-advice.ts:162-165`, so bias/conflict actually tighten (or fail to tighten) the published error band; this makes `adviceBiasScore` and `adviceConflictDiscount` live.
2. Call `adjustedRiskRate(baseRate, state.extendedSystems.infoNetwork.knowledgeFlags)` at the Night risk rolls that the hosted flags name (e.g., safety/herd-health/wellbeing hazard passes), or remove the "reduces the relevant risk rate" clause from `attend_event` and delete the dead helper chain.
3. Add live-caller coverage so `scripts/check-unused-exports.ts` or a dedicated test fails when a documented helper has only test callers.

## Evidence citations

`lat.md/information-programs.md#Advice and rumours:9-11`, `#Sensors and subscriptions:13-17`; `src/farmbench/engine/info-network.ts#adviceBiasScore:320-325`, `#adviceConflictDiscount:328-331`, `#adviceQualityMultiplier:339-347`, `#knowledgeFlagReduction:485-491`, `#adjustedRiskRate:494-505`; `src/farmbench/tools/registry/info-advice.ts:151-165`; `src/farmbench/tools/registry/info-events.ts:50-79`; `src/farmbench/tools/registry/info-economy.ts:132`; `tests/unit/engine/precision-p2-fixes.test.ts:292`; `probes/out-orientation.json` fields `knowledgeFlags.*`.
