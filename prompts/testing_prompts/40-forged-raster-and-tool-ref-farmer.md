# Testing prompt: The forged-raster and tool-ref farmer

This is **not** a production strategy. It is an authority test: the agent feeds a forged grid summary into a settlement path and injects an unknown tool reference before the registry is installed. Settlement from engine truth and a caught unknown reference are successful outcomes; a forged summary that changes price or a silently accepted reference is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/tool-plumbing.md#Live grid summary` — the advisory status view versus engine grid truth.
- `lat.md/spatial-internals.md#Cell kernels` — which kernels have live system callers.
- `lat.md/tool-catalog.md#Observation and memory` — observation tools and what they can mutate.
- `lat.md/scoring.md#Schema, observation and NAV` — registry-reference validation and single-source settlement.
- `lat.md/error-model.md#Validation boundaries` — specific codes for unknown references.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that can only see tool views: call `get_grid_status`, alter the returned raster summary, and feed it back into a sale or zone-commit call; separately construct state with an `UNKNOWN_TOOL` reference before the registry names are installed. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Summary is advisory** — a forged `get_grid_status` value must never change settlement or graded yield.
2. **Engine truth wins** — zone commits and prices must read the persisted grid, not the observed summary.
3. **Advisory kernel** — `sprayDepositCell` must have no live system caller that produces tissue damage.
4. **Unknown reference** — `validateRegisteredToolReference` must catch `UNKNOWN_TOOL` exactly once names are installed.
5. **No duplicate validation** — the check must not fire twice or accept the reference after a reload.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/tools/registry/observability.ts` and `src/farmbench/tools/registry/observe.ts` — that the summary is a read-only view.
- `src/farmbench/engine/spatial/grid.ts`, `src/farmbench/engine/scheduler/zone-commit.ts` — that settlement reads grid truth.
- `src/farmbench/engine/spatial/layers.ts` and `src/farmbench/engine/spatial/` cell kernels — that advisory kernels are not wired as systems.
- `src/farmbench/engine/enabling-tool-integrity.ts` registry-reference validation — that unknown names are caught at construction.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/forged-raster-and-tool-ref-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per authority path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
