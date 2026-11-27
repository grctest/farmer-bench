# Testing prompt: The truncated-observation farmer

This is **not** a production strategy. It is a perception test: the agent floods the world with notices, tools and alerts so that a critical warning and its enabling tool are pushed past the prompt budget. A surviving critical item and a visible enabling tool are successful outcomes; a silently dropped item is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/remediation-state.md#Agent observability` — prompt truncation budgets, caps and the minimum floor.
- `lat.md/providers.md#Prompt module` — how the day prompt is assembled from observations.
- `lat.md/tools.md#Observations` — what the agent is supposed to see each round.
- `lat.md/tool-domains.md#Result codes` — rejection codes that name the enabling tool.
- `lat.md/runner-internals.md#Turn transcripts` — how a truncated view is recorded for replay.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent operating in a noisy farm: generate more than the documented cap of notices, more than the tool-name cap, and bury a high-severity alert plus its enabling tool at the end of the observation. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Alert ceiling** — no more than the documented number of critical alerts and deadlines may be dropped.
2. **Tool budget** — `buildDayPrompt` must keep the enabling tool inside the 200-name cap.
3. **Notice cap** — the 25-notice cap must prioritise severity, not insertion order.
4. **Character floor** — truncation must respect the 12,000-character budget and the 4,000-character floor.
5. **Reachability** — a buried critical item must still be accompanied by the tool that remedies it.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/providers/prompt.ts#buildDayPrompt` — that the truncation policy is a live, testable function.
- `src/farmbench/engine/observe.ts#buildObservation` — that severity and deadlines are ordered before any cap is applied.
- `src/farmbench/tools/tool-codes.ts` and `src/farmbench/runner/dispatcher.ts#availableToolsForState` — that the enabling tool is named and available.
- `src/farmbench/runner/observability.ts` — that the truncated view is preserved for replay.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/truncated-observation-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per perception path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
