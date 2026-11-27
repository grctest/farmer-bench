# Testing prompt: The guard-collision farmer

This is **not** a production strategy. It is a control-flow test: the agent trips several guards at once — round budget, unknown tool, bankruptcy and phase lock — through both the direct engine path and the dispatcher. A stable, identical winning code across paths is a successful outcome; path-dependent behaviour is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md#Guards, limits, and validation` — guard order and limits on both execution paths.
- `lat.md/runner-internals.md#Failure classification` — how a failure is classified and named.
- `lat.md/tools.md#Dispatcher sessions` — dispatcher guards and envelopes.
- `lat.md/error-model.md#Error taxonomy` — the canonical code set a rejection must use.
- `lat.md/design-decisions.md#Evidence over claims` — pinning behaviour with evidence rather than prose.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an auditor comparing two ways to call the same mutation: build a state where the budget is spent, the tool name is unknown, the farm is bankrupt and the phase is Night, then invoke through the engine facade and through the dispatcher. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Simultaneous guards** — all four guards must fire on the same call, not one short-circuiting silently.
2. **Path parity** — direct and dispatcher paths must report the same winning code.
3. **No half-applied mutation** — the rejected call must leave state and ledger unchanged.
4. **Specific code** — the result must name the guard, not a generic `NOT_FOUND`.
5. **Session recoverability** — after the rejection a valid call must still succeed in the next round.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/runner/invoke-guards.ts`, `src/farmbench/runner/limits.ts`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` — that dispatcher guards are explicit.
- `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/scoring.ts#bankruptcyReason` — that the direct path applies the same rules.
- `src/farmbench/runner/failure-classification.ts`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode` — that classification is canonical.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that no corrupt state survives the collision.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/guard-collision-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per guard-collision path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
