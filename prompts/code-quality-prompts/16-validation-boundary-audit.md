# Code-quality prompt: The validation-boundary auditor

You are improving FarmBench's trust boundaries by ensuring catalog data, tool arguments, provider payloads, and persisted reads are all validated where they enter the system and fail as explicit rejections with no partial state. The purpose is to keep malformed external input from reaching engine state, where a half-applied mutation would break determinism and scoring comparability.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/error-model.md#Validation boundaries` — the four trust boundaries and the requirement that failures become explicit rejections.
- `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md` — catalog validation and provenance rules.
- `lat.md/tool-domains.md`, `lat.md/persistence-formats.md` — tool argument schemas and persisted JSON validation.
- `lat.md/runner-internals.md` — transactional invoke and batch rollback behavior.

From these documents first, learn which inputs are untrusted and what each boundary is supposed to reject, so validation is added at the seam rather than scattered through domain code.

## 2. Adopt the role

Adopt the perspective of a senior engineer hardening input boundaries without changing valid behavior. Validate at the boundary with closed schemas and typed errors, return retriable rejections for malformed batches, and guarantee that a failed validation leaves no half-applied mutation. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the validation loop

For each trust boundary, verify the whole reject-then-recover path:

1. **Inventory entry points** — list every place external data enters: catalog loads, tool args, provider payloads, and persisted reads.
2. **Check schema enforcement** — confirm each entry point validates against a closed schema and rejects unknown or out-of-range values with a typed error.
3. **Verify transactional behavior** — ensure a rejected tool call or batch does not leave state partially mutated; the dispatcher must roll back cleanly.
4. **Check error codes** — boundary failures map to stable codes (`FarmBenchValidationError`, `ToolInputError`, `BATCH_TOO_LARGE`, `PHASE_ADVANCEMENT_NOT_FINAL`) rather than generic errors.
5. **Exercise malformed inputs** — add fixed-seed tests for missing fields, wrong types, aliases, oversized batches, and corrupt persisted JSON.
6. **Validation** — run `bun run catalog`, `bun test`, argument-schema tests, `bun run check`, and `lat check`.

## 4. Verify reality against intent in the codebase

Check the real boundary implementations and rollback paths:

- `src/farmbench/catalog/validate.ts#validateCatalogValue`, `src/farmbench/catalog/loader.ts#loadCatalogBundle`.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` — schema validation and transactional invoke/batch rollback.
- `src/farmbench/persistence/persisted-json.ts#parsePersistedState` — validation of reads from disk.
- `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `#classifyToolError` — canonical rejection codes.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated, and do not loosen a schema or accept a previously rejected value to make a test pass. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs, and do not change physics, calibrated values, or golden fixtures.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/validation-boundary-audit/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3 (including a boundary-by-boundary acceptance/rejection matrix), and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed fixes in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun run catalog`, `bun test`, `bun run check`, and `lat check` output as evidence.
