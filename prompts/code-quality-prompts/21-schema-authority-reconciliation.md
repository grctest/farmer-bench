# Code-quality prompt: The schema-authority reconciler

You are improving FarmBench's argument and value contract: every key set, alias, result code, and persisted field should have one declaring owner, and every boundary should validate against that owner. The purpose is to stop a value accepted at one seam from being rejected or reinterpreted at another.
 The focus is single ownership of validation schemas across boundaries.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/schema-authority-reconciliation/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/test", or "consolidate" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/code-quality-improvements.md#Error handling and trust boundaries` — which boundaries must reject before a handler sees the value.
- `lat.md/code-quality-improvements.md#Gates and verification` — the checks that prove a normalization is behavior-preserving.
- `lat.md/invariants.md#Invariant hub` — state-shape authorities that must agree with validation.
- `lat.md/runner-internals.md#Guards, limits, and validation` — tool-argument validation and its canonical codes.

From these documents first, understand which module owns each contract and where a duplicate declaration has begun to drift.

## 2. Adopt the role

Adopt the perspective of a senior TypeScript engineer responsible for the contract under review. You may propose edits to source and backlinks, but you must not change runtime behavior or values in this pass. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the loop

Walk the docs and the source together, checking that each claim has a live implementation owner and that no drift is hidden behind a generated artifact.

1. **Authority inventory** — list every place that claims authority over tool arguments, catalog values, result codes, and persisted JSON, and decide which is canonical.
2. **Divergent key sets** — find duplicated or divergent lists where a value accepted at one seam is rejected or reinterpreted at another.
3. **Validator parity** — verify Ajv strict options and bracket-access handling are consistent across catalog, tool-arg, and persisted-state validation.
4. **Consolidation proposal** — propose a single owner per key set without loosening a rejection or changing a published code.
5. **Validation** — attach `bun run catalog`, argument-schema tests, `bun run check`, and `lat check` output proving valid inputs still pass and malformed inputs still fail.

## 4. Verify reality against intent in the codebase

Go beyond the doc list into the implementation. Check that every proposed change points at a symbol that actually exists and still owns the behavior the section claims. Specifically verify:

- `src/farmbench/runner/tool-validation.ts#validateToolArgs` — the dispatch boundary.
- `src/farmbench/tools/registry.ts#exportToolSchemas` — the provider-visible projection of the same contract.
- `src/farmbench/catalog/validate.ts#validateCatalogValue`, `src/farmbench/persistence/persisted-json.ts#parsePersistedState` — the non-tool owners that must agree.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` — the state and code authorities.

## 5. Scope guardrails

Keep scope on implementation structure and provenance. Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated — this prompt is not a cleanup pass. Do not edit generated instruction files, `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/schema-authority-reconciliation/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Attach `bun run catalog`, argument-schema tests, `bun run check` and `lat check` output as evidence that the proposed change preserves behavior.
