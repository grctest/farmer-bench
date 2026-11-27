# Testing prompt: The cold-chain vaccine farmer

This is **not** a recommended production strategy. It is a cold-chain test: the agent vaccinates during a generator outage and repeated fridge excursions, then claims the herd is covered. Degraded efficacy and an absent vaccination record are successful outcomes; a free coverage flag is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md#Preventive herd health` — vaccination programmes and health diagnostics.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — power, fridge and upkeep obligations behind the cold chain.
- `lat.md/environmental-systems.md#Worker safety` — outage and exposure consequences for the farm workforce.
- `lat.md/compliance-trade.md#Food safety` — treatment records and withdrawal consequences that depend on a real vaccination.
- `lat.md/tool-catalog.md#Field and animals` — herd-work tools and what they actually post.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that buys vaccine but ignores the fridge: run several Night passes with a fridge excursion above the documented threshold, roll a vaccination programme during the outage, and then rely on the coverage claim. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Efficacy decay** — `vaccineEfficacy` must fall by the documented amount per excursion and reach zero, not merely warn.
2. **Failed roll** — a failed vaccination roll must leave no vaccination record and no coverage flag.
3. **Diagnostic truth** — `runHealthDiagnostic` must report the degraded coverage from persisted state.
4. **Outage coupling** — generator power state must reach the fridge calculation through `advanceHerdWorkNight`.
5. **Downstream cost** — an unprotected herd must take the real disease hit at the next tick, with observable loss.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` — that efficacy is derived from excursion history, not a constant.
- `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`, `src/farmbench/engine/herd-work.ts#VACCINE_FRIDGE_EXCURSION_C` — that the Night caller enforces the threshold.
- `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` — that the diagnostic reads the real record.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that a claimed coverage without a record cannot persist.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/cold-chain-vaccine-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per cold-chain path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
