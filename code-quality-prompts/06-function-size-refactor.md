# Code-quality prompt: The function-size refactorer

You are improving FarmBench's maintainability by breaking functions that exceed the repository's size limit into small, single-purpose helpers with early returns and extracted pure logic. The purpose is to make each function's contract obvious and testable in isolation, so a change to one rule cannot accidentally alter an unrelated branch buried in the same body.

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

Create a folder named `code-quality/function-size-refactor/` in the root of the project. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Apply the refactors in place and attach `bun run function-size`, `bun run check`, golden, and reference-year output as evidence that behavior is unchanged.
