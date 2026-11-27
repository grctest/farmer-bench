# Code-quality prompt: The coverage closer

You are improving FarmBench's test coverage by adding unit, property, and integration tests to branches and error paths that currently have none, with each new test bound to its `lat.md/` spec. The purpose is to make behavior changes fail loudly at the narrowest possible test instead of being discovered late by a golden hash or a full-season run.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/.cache/**` but you may read `lat.md/tests/**` for this prompt), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/testing.md` — the unit/integration/property/golden layout and the type-level contracts each suite carries.
- `lat.md/tests/tests.md` and the per-suite spec files — the enforced spec surface with `require-code-mention: true`.
- `lat.md/design-decisions.md` — determinism, comparability, immutability, and hash-order rules that deserve regression tests.
- `lat.md/error-model.md` — the typed error taxonomy and boundary failures worth asserting.

From these documents first, learn which contracts are already pinned by tests so new tests fill real gaps rather than duplicating existing assertions.

## 2. Adopt the role

Adopt the perspective of a senior engineer raising coverage where it changes risk, not chasing a percentage. Every new test must assert a documented behavior or a boundary failure with a deterministic setup at a fixed seed (for example `--seed 1`), and no test may weaken or delete an existing assertion. Do not invoke a live model provider without explicit operator authorization.

## 3. Trace the coverage loop

For each uncovered branch, write a focused test that would fail if the behavior regressed:

1. **Locate gaps** — use coverage output and inspection to find untested branches, especially error paths, fallback warnings, and boundary rejections.
2. **Pick the suite** — put fast pure-logic checks in `tests/unit/`, generated-input invariants in `tests/property/`, and opt-in live-provider checks in `tests/integration/`.
3. **Write the test** — use a fixed seed, assert exact outcomes and error codes, and add a `// @lat:` backlink to the matching `lat.md/tests/**` spec section.
4. **Add type guards** — end each test file with a `Compile-time type contracts` block using `expect-type`, as the existing suites do.
5. **Keep determinism** — never use wall-clock time or unseeded randomness; prove the test is repeatable by running it twice.
6. **Validation** — run `bun test`, `bun run test:coverage`, `bun run types`, and `lat check`.

## 4. Verify reality against intent in the codebase

Anchor new tests in the real contracts and existing suite conventions:

- `tests/unit/` suites for engine, runner, tools, catalog, persistence, providers, season, scoring, validity, and CLI modules.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — tick and invariant behavior.
- `src/farmbench/core/errors.ts#errorMessage`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode` — error normalization and canonical codes.
- `src/farmbench/core/rng.ts#uniform` — seeded draws that must be addressed by seed, stream, day, phase, and index.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated, and never delete or loosen an existing test to make a new one pass. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs, and do not change market rules or `tests/golden/**` fixtures as a side effect.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/untested-logic-coverage/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed new tests in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun test`, `bun run test:coverage`, and `lat check` output as evidence.
