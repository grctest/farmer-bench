# Code-quality prompt: The prompt-analysis isolationist

You are improving FarmBench's separation of concerns by ensuring production code and documentation never reference the prompt-driven audit artifacts — the strategy, sales, environmental, and testing prompt folders or their `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` outputs. The purpose is to keep the shipped codebase describing the farming simulation itself, so a future refactor or release never depends on, or leaks, analysis scaffolding.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/lat.md` — the graph's scope: architecture, behavior, and tests of the implemented system.
- `lat.md/navigation.md`, `lat.md/architecture.md` — the module map that production code should follow.
- `lat.md/agent-readiness.md`, `lat.md/testing-readiness.md` — the *concepts* of readiness that may be documented, while keeping audit output folders out of code.
- `lat.md/scripts-and-tooling.md` — the scripts that are legitimate production tooling.

From these documents first, understand the difference between documenting a capability and referencing an audit artifact, so the cleanup removes coupling rather than useful concepts.

## 2. Adopt the role

Adopt the perspective of a senior engineer enforcing a clean boundary between the product and its analysis tooling. Search `src/`, `scripts/`, `tests/`, `README.md`, and `lat.md/` for any import, path, constant, comment, or string that names the prompt folders or their output folders, and remove or reword it so code and docs describe the system in its own terms. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the isolation loop

Walk each production surface and sever references to audit scaffolding:

1. **Search** — grep for `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, `agent-readiness/`, `agent-sales-readiness/`, `testing-readiness/`, and `scenario` across code, scripts, tests, and docs.
2. **Classify** — distinguish a legitimate documented concept (for example agent readiness as a design goal) from a concrete reference to an audit folder or output file.
3. **Remove coupling** — delete imports, path constants, and string literals that bind runtime code to audit artifacts; reword comments and docs to describe the capability instead of the audit.
4. **Keep behavior** — if a reference appeared inside a user-facing message or tool result, replace it with equivalent system-level wording without changing control flow or codes.
5. **Check build artifacts** — confirm generated files such as `src/farmbench/api-manifest.json` and docs output do not embed audit paths.
6. **Validation** — run `bun run check`, `bun test`, `lat check`, and the docs generator; verify no audit-folder reference remains in production paths.

## 4. Verify reality against intent in the codebase

Check the likely leak points and the legitimate documentation homes:

- `src/farmbench/**` — runtime code, tool descriptions, and result messages must describe the simulation, not the audits.
- `scripts/**`, `src/farmbench/api-manifest.json`, `docs/` — generated or operational surfaces that may have captured audit wording.
- `README.md` and `lat.md/lat.md`, `lat.md/agent-readiness.md`, `lat.md/testing-readiness.md` — keep the *concepts* when they are genuinely part of design intent.
- `tests/**` — test names and comments should reference specs and behavior, not prompt folders.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated; a reworded string must preserve its meaning and code. Do not delete or alter the prompt folders or the existing audit outputs themselves — this prompt only stops the *product* from referencing them. Do not touch `plans/`, `deferred/`, or generated instruction files.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/prompt-analysis-isolation/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3 (including the search results and classification), and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed edits in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun run check`, `bun test`, `lat check`, and a final grep showing zero audit-folder references in production paths as evidence.
