# Code-quality prompt: The function-size refactorer

You are improving FarmBench's maintainability by breaking functions that exceed the repository's size limit into small, single-purpose helpers with early returns and extracted pure logic. The purpose is to make each function's contract obvious and testable in isolation, so a change to one rule cannot accidentally alter an unrelated branch buried in the same body.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/testing.md` — the architecture and size gates enforced by the aggregate check.
- `lat.md/scripts-and-tooling.md` — `scripts/check-function-length.ts` and its thresholds.
- `lat.md/design-decisions.md` — immutable state and hash order, which extracted helpers must not disturb.
- `lat.md/simulation.md` — tick-system boundaries that may already define the right extraction seams.

From these documents first, understand what the size gate actually measures and which ordering or immutability obligations constrain where helper code may live.

## 2. Adopt the role

Adopt the perspective of a senior engineer doing a behavior-preserving refactor against `bun run function-size`. Extract helpers only along existing responsibility seams, keep every draw, hash input, and state transition in the same order, and never change a value to make a function shorter. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the refactor loop

For every function flagged by the size gate, reduce it without changing its observable behavior:

1. **Identify oversized functions** — run `bun run function-size` and list every offending function with its file and symbol.
2. **Map responsibilities** — split each body into coherent phases (validation, computation, mutation, reporting) and note which are pure and which touch state.
3. **Extract helpers** — move each phase into a named local or module-private helper with a clear parameter/return contract; prefer early returns over deep nesting.
4. **Preserve order and draws** — keep RNG draw order, canonical serialization order, and Night subsystem order byte-for-byte; do not reorder object keys or loops.
5. **Cover the helpers** — add or extend unit tests for extracted branches, keeping the existing `// @lat:` spec backlinks intact.
6. **Validation** — run `bun run function-size`, `bun run check`, golden tests, and `bun run reference:check`.

## 4. Verify reality against intent in the codebase

Check where the current size pressure comes from and which domain owns each extracted phase:

- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/facade.ts#endPhase` — orchestration functions with fixed system order.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/observe.ts#buildObservation` — reporting passes with sorting obligations.
- `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/tools/registry.ts` — large tool handlers suitable for phase extraction.
- `scripts/check-function-length.ts` — the authoritative size rule and any existing exemptions.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated; extraction is a structural move, not a deletion. Do not change physics, calibrated values, RNG streams, or canonical ordering, and do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/function-size-refactor/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed refactors in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun run function-size`, `bun run check`, golden, and reference-year output as evidence that behavior is unchanged.
