# Code-quality prompt: The public-API curator

You are improving FarmBench's public API surface by keeping the `public/` barrels and generated `api-manifest.json` curated, stable, and consistent with the documented architecture, so internal refactors never break consumers. The purpose is to give external callers one predictable import path per facet and to make any API change visible in review rather than accidental.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/public-api.md` — the curated surface, version constants, settings, logging, and discriminated tool envelopes.
- `lat.md/api-barrels.md` — the top-level, engine, domain, and operations barrels.
- `lat.md/scripts-and-tooling.md` — `generate-api-manifest.ts` and `check-api-manifest` behavior.
- `lat.md/architecture.md` — the dependency direction and why consumers import barrels, not internal modules.

From these documents first, learn which exports are intentionally public and which internal modules must stay hidden, so curation does not remove a supported symbol.

## 2. Adopt the role

Adopt the perspective of a senior engineer owning the package's public contract. Re-export through the correct barrel, keep tool responses as discriminated unions, regenerate the manifest after any surface change, and treat removal of an export as a deliberate, documented decision rather than incidental cleanup. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the API loop

For each public surface, verify it matches the documented contract:

1. **Inventory exports** — list what `src/farmbench/index.ts`, `ops-surface.ts`, and the `public/` barrels re-export, and compare with `api-manifest.json`.
2. **Check grouping** — confirm engine facets, domain barrels, and operations facets match the groupings in `lat.md/api-barrels.md`; move misplaced re-exports to the correct barrel.
3. **Preserve discriminated results** — verify tool envelopes remain discriminated unions with `ok` narrowing via the existing predicates, and that failures carry the typed failure data.
4. **Hide internals** — ensure no internal-only module is exported directly from a public barrel, while keeping every legitimately public symbol reachable.
5. **Regenerate and document** — run the manifest generator, update `lat.md/` links to any moved symbol, and note any deliberate surface change with a narrow `src/path/to/file.ts#symbol` link.
6. **Validation** — run `bun run api:check`, `bun run unused-exports`, `bun run orphans`, `bun run check`, and `lat check`.

## 4. Verify reality against intent in the codebase

Check the authoritative barrels and manifest before editing:

- `src/farmbench/index.ts`, `src/farmbench/public-engine.ts`, `src/farmbench/ops-surface.ts`.
- `src/farmbench/public/*.ts` — engine facets (`engine-core.ts`, `engine-finance.ts`, `engine-livestock.ts`, `engine-markets.ts`, `engine-operations.ts`, `engine-production.ts`, `engine-misc.ts`) and domain/ops barrels.
- `src/farmbench/api-manifest.json`, `scripts/generate-api-manifest.ts` — the generated shape and its check.
- `src/farmbench/runner/dispatcher.ts#ToolEnvelope`, `#ToolFailureData`, `#isSuccessfulEnvelope`, `#isFailedEnvelope` — the discriminated tool envelope.
- `src/farmbench/version.ts#VERSION`, `#ENGINE_VERSION`, `#SCHEMA_VERSION` — version constants recorded in provenance.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated, and do not drop a supported export merely because it is unused internally. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs, and do not change physics, values, or golden hashes.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/public-api-surface-hygiene/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3 (including the barrel-to-manifest comparison), and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed curation in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun run api:check`, `bun run check`, and `lat check` output as evidence that the surface is consistent.
