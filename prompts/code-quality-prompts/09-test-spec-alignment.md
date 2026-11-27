# Code-quality prompt: The test-spec aligner

You are improving FarmBench's test governance by ensuring every enforced spec section is covered by exactly one code reference and every test group points back to the spec it verifies. The purpose is to keep `lat check` a meaningful gate: a new test group without a spec, or a spec without a test, must be visible in review rather than silently rotting.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the `lat.md/tests/**` spec files plus `lat.md/testing.md`, and the (non-test) `lat.md` doc files (do not read `plans/`, `deferred/`, `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/tests/tests.md` — the root spec and its `require-code-mention: true` frontmatter.
- The per-suite spec files (`unit-*.md`, `property-*.md`, `integration.md`, `golden.md`) — the leaf sections that must have a leading paragraph and exactly one code mention.
- `lat.md/testing.md` — the description of the backlink model and the `lat check` failure modes.

From these documents first, understand which spec sections exist, which test files they map to, and what each spec promises to verify.

## 2. Adopt the role

Adopt the perspective of a test-suite owner aligning code references with enforced specs. You may add missing spec sections, refine descriptions, and place or move `// @lat:` comments next to the relevant test, but you must not weaken assertions or delete tests. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the alignment loop

Reconcile specs and code in both directions:

1. **Spec inventory** — list every leaf spec section and check it has a one-sentence overview of at most 250 characters and describes what the test verifies and why.
2. **Code coverage** — verify each spec has exactly one `// @lat:` comment in test code, placed at the test that covers it, not at the top of the file.
3. **Fix missing links** — add a spec section for an uncovered test group or move a duplicated/misplaced reference to the correct test.
4. **Split over-broad specs** — where one spec covers several distinct behaviors, divide it into focused leaf sections with one code reference each.
5. **Keep descriptions truthful** — update a spec's wording when the test's actual assertion has changed, without deleting coverage.
6. **Validation** — run `lat check`, `bun test`, and `bun run types` until no unreferenced spec or dangling code reference remains.

## 4. Verify reality against intent in the codebase

Check the spec claims against the real test bodies:

- `tests/unit/**`, `tests/property/**`, `tests/integration/**`, `tests/golden/**` — the files carrying `// @lat:` comments.
- `lat.md/tests/unit-core.md`, `lat.md/tests/unit-engine.md`, `lat.md/tests/unit-tools.md`, `lat.md/tests/unit-cli.md` — high-density spec areas to audit first.
- `lat.md/tests/property-engine.md`, `lat.md/tests/property-core.md`, `lat.md/tests/golden.md` — generated-input and whole-run contracts.
- `scripts/check-*-test*` conventions and `package.json` test scripts for how suites are selected.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated, and never delete a test or spec to make `lat check` pass. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs, and do not change `tests/golden/**` fixtures or comparability notes.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/test-spec-alignment/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed spec and backlink edits in `findings-and-fixes.md` only (do NOT apply to source) and attach `lat check` and `bun test` output as evidence that every section is covered exactly once.
