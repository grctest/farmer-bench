# Code-quality prompt: The error-model unifier

You are improving FarmBench's error handling by routing ad-hoc string throws and loose result codes through the typed error taxonomy and closed `ToolResultCode` union, so callers can distinguish agent mistakes, domain rejections, provider failures, and harness faults. The purpose is to stop a bad tool argument from being scored as a model failure and to keep tool result codes stable for agents and tests.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/error-model.md` — the four-family taxonomy, tool result codes, provider failures, validation boundaries, fallback warnings, and harness faults.
- `lat.md/core-primitives.md` — the numerics/error/fallback vocabulary.
- `lat.md/tool-domains.md`, `lat.md/public-api.md` — the agent-visible tool envelopes and discriminated results.
- `lat.md/design-decisions.md#Compile-time strictness` — `errorMessage` as the single audited `unknown`-to-`string` extractor.

From these documents first, learn which error family each failure belongs to and which codes are already canonical, so unification never invents a competing taxonomy.

## 2. Adopt the role

Adopt the perspective of a senior engineer tightening the error contract without changing which operations succeed or fail. Replace raw `throw new Error("...")` and loose string codes with the appropriate typed error or canonical result code, preserve retryability and status mapping, and normalize every caught `unknown` through `errorMessage`. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the error loop

For each error path, classify it and route it through the canonical model:

1. **Inventory throws and codes** — find raw throws, string-returned codes, and `catch` blocks that cast the caught value.
2. **Classify** — assign each failure to a family: validation/shape (`FarmBenchValidationError`), agent input (`ToolInputError`), domain rejection, provider failure, or harness fault (`HarnessError`).
3. **Normalize messages** — replace casts with `errorMessage` and keep harness fault records bounded by `MAX_HARNESS_FAULTS`.
4. **Use canonical codes** — return codes from `CANONICAL_TOOL_ERROR_CODES` and narrow handler strings with `requireToolResultCode` at the dispatcher seam.
5. **Preserve fallbacks** — keep recoverable degradations recorded via `withFallbackWarnings`/`recordFallbackWarning` rather than converting them to hard failures or swallowing them.
6. **Validation** — run `bun run types`, `bun run check`, error-model unit tests, and `lat check`.

## 4. Verify reality against intent in the codebase

Check the authoritative definitions and seams before editing:

- `src/farmbench/core/errors.ts#ERROR_CODES`, `#FarmBenchError`, `#ToolInputError`, `#HarnessError`, `#errorMessage`, `#harnessFaultFrom`, `#appendHarnessFault`, `#MAX_HARNESS_FAULTS`.
- `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `#TOOL_RESULT_CODES`, `#ToolResultCode`, `#requireToolResultCode`, `#canonicalToolCode`, `#classifyToolError`.
- `src/farmbench/tools/registry-types.ts#ToolInvocationResult`, `#toolStatusForCode` — the loose-to-closed narrowing seam.
- `src/farmbench/providers/types.ts#ProviderError`, `#classifyProviderError` — transport/HTTP errors kept separate from farm-domain errors.
- `src/farmbench/core/fallback-warnings.ts#withFallbackWarnings`, `#recordFallbackWarning` — warning paths that must survive.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated, and do not change which operations fail or succeed or alter agent-visible status mapping. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs.

## 6. Deliverables

Create a folder named `code-quality/error-model-consistency/` in the root of the project. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Apply the changes in place and attach `bun run check`, error-model test, and `lat check` output as evidence.
