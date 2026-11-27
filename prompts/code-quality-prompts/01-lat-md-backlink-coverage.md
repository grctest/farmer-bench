# Code-quality prompt: The lat.md backlink maintainer

You are improving FarmBench's documentation contract: every meaningful implementation symbol is described by a focused `lat.md/` section, and every symbol the prose names is linked to the narrowest source location. The purpose is to make the knowledge graph a trustworthy map of the code so future sessions can navigate by concept instead of guessing filenames — not to add prose volume or turn `lat.md/` into a changelog.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/lat.md` — the graph index and how sections are linked.
- `lat.md/navigation.md` — task-to-module mapping and source entry points.
- `lat.md/architecture.md`, `lat.md/public-api.md`, `lat.md/api-barrels.md` — the module layers and the curated exports.
- `lat.md/testing.md` — the enforced spec/backlink model that code comments participate in.

From these documents first, understand which symbols are architectural anchors, what each section is responsible for, and where a source backlink is required versus optional before changing any code.

## 2. Adopt the role

Adopt the perspective of a senior TypeScript engineer responsible for the `lat.md/` knowledge graph and its code backlinks. You may edit `lat.md/` and add or enrich `// @lat:` comments in source, but you must not change runtime behavior or values. Work from a fixed seed (for example `--seed 1`) when reproducing anything, and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the documentation loop

Walk the graph and the source together, checking that each link resolves to the right scope and that no implementation symbol is left undocumented:

1. **Inventory** — list exported functions, classes, constants, and types across `src/farmbench/` and note which have a `// @lat:` backlink to a `lat.md/` section.
2. **Section coverage** — for each undocumented symbol, find the existing `lat.md/` section that already describes its behavior and add the backlink there; only create a new section when none fits.
3. **Link specificity** — replace whole-file links with narrow symbol links of the form `src/foo.ts#myFunction` wherever prose names a function, class, constant, or method.
4. **Leading paragraphs** — confirm every section, including new ones, has a one-sentence overview of at most 250 characters before any child headings.
5. **Navigation** — add or update `lat.md/navigation.md` entries so a future agent can reach the newly documented subsystem from a task description.
6. **Validation** — run `lat check` and the aggregate `bun run check`, resolving every dangling reference and missing section.

## 4. Verify reality against intent in the codebase

Go beyond the doc list into the implementation. Check that each backlink points at a symbol that actually exists and still owns the behavior the section claims:

- `src/farmbench/engine/facade.ts#createRun`, `#endPhase`, `#snapshot`, `src/farmbench/engine/tick.ts#runTick` — run lifecycle anchors.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/runner/dispatcher.ts#invokeTool` — tool surface anchors.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/season/orchestration.ts#orchestrateSeason` — benchmark anchors.
- `src/farmbench/core/rng.ts#RNG_STREAMS`, `src/farmbench/core/canonical.ts#canonicalHash` — determinism anchors.
- Any symbol referenced in `lat.md/` prose as a bare code span should be converted to a full-path `src/path/to/file.ts#symbol` wiki link.

## 5. Scope guardrails

Keep scope on documentation structure and backlinks. Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated — this prompt is not a cleanup pass. Do not edit generated instruction files, `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`, and do not reference the `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` audit folders anywhere in code or docs.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/lat-md-backlink-coverage/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed backlink and section changes in `findings-and-fixes.md` only (do NOT apply to source), then run `lat check` and `bun run check` and record their output as evidence that every link resolves.
