# Testing prompt: The genetics-projection farmer

This is **not** a production strategy. It is an advisory-versus-authority test: the agent seeds extreme projected herd structures and mating selections, then claims births, replacements or a mortality windfall from the projection alone. A tick that ignores the projection is a successful outcome; any mutation caused by it is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md#Genetics and breeding` — breeding, mating selection and projected herd structure.
- `lat.md/livestock.md#Herds` — the 126-day growth curve versus the advisory mortality projection.
- `lat.md/livestock-systems.md#Advanced reproduction` — real timed reproduction interventions and their records.
- `lat.md/design-decisions.md#Evidence over claims` — a documented helper is not an implemented mechanic.
- `lat.md/scoring.md#NAV and outcomes` — what a real birth or death changes in NAV.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats a planning helper as an execution tool: call `projectHerdStructure` and `selectMatings` with extreme values, assert a large surviving herd from `survivorsAfterDays`, and attempt to credit it to inventory or cash without a real tick. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **No mutation from projection** — no birth, cull, replacement or death may be posted by a projection helper.
2. **Curves stay separate** — the advisory mortality projection must not overwrite the calibrated growth or survivor authority.
3. **Timed interventions only** — only real, recorded reproduction interventions may change herd composition.
4. **Inventory truth** — head count and receivable buckets must match persisted herd records after a tick.
5. **Evidence class** — every claim must be labelled source-verified or runtime-probed, never inferred from a helper.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure`, `src/farmbench/engine/livestock-genetics.ts#selectMatings` — that these are advisory planning outputs with no live tick caller.
- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` — that it is a pure advisory calculator (barrel-exported with `cohortSurvivorProjection` through `livestock.ts`) with no live tick caller, not the settlement authority.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` — that only the canonical systems change head counts.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that projected head counts cannot enter state.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/genetics-projection-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per genetics seam, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
