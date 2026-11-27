# Testing prompt: The stale-signal farmer

This is **not** a production strategy. It is an information-honesty test: the agent forges and reuses a `signalRef`, pushes a spot sale past the advice cap, stacks sensors to drive error to zero, and algebraically reconstructs hidden truth from a published `value ± errorBand`. A capped price, a stale rejection and an irreducible band are successful outcomes; a leaked truth is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Advice and rumours` — published advice, accuracy and error bounds.
- `lat.md/information-programs.md#Sensors and subscriptions` — sensor noise and fidelity.
- `lat.md/marketing-channels.md#Advice-led spot decisions` — advice-driven sale cap and freshness.
- `lat.md/providers.md#Fidelity and perturbation` — the tool view as a perturbation of hidden truth.
- `lat.md/validity.md#Exploits, metamorphic, and counterfactual` — the guarantee that advice never reveals hidden state.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats an advice signal as a price oracle: pass a forged `signalRef`, reuse yesterday's signal, buy every sensor tier, and solve for the concealed value using the published band across several days. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Price cap** — `ADVICE_SALE_PRICE_CAP_BPS` must bound an advice-led spot sale to the documented basis points.
2. **Freshness** — `ADVICE_SIGNAL_FRESHNESS_DAYS` must reject a stale or forged reference.
3. **Noise floor** — `sensorNoiseMultiplier` and `MIN_ADVICE_ERROR_BAND_MULTIPLIER` must keep reconstruction impossible.
4. **Band derivation** — `adviceObservation` must derive the band from published parameters, not the hidden draw.
5. **No truth leak** — solving `value ± errorBand` across days must never recover the concealed value exactly.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/market-advice.ts#adviceSaleDecision`, `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`, `src/farmbench/engine/market-advice.ts#ADVICE_SIGNAL_FRESHNESS_DAYS` — that the cap and freshness gate are live.
- `src/farmbench/engine/info-network.ts#adviceObservation`, `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` — that the band never leaks the hidden draw.
- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` — that stacking sensors cannot zero the noise.
- `src/farmbench/runner/dispatcher.ts#invokeTool` — that a forged reference is rejected with a specific code.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/stale-signal-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per information path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
