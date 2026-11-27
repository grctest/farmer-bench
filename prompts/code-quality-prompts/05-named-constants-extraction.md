# Code-quality prompt: The named-constants extractor

You are improving FarmBench's comprehensibility and safety by replacing unexplained inline literals with named, documented constants that live in the module that owns them. The purpose is to make magic thresholds, tolerances, and format strings self-explanatory and to stop silent divergence when the same rule is expressed in two places.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/design-decisions.md` — hash order, comparability, and resource discipline; many literals are frozen contracts.
- `lat.md/core-primitives.md` — money, units, and calendar constants that must keep exact values.
- `lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md` — provenance rules for calibrated versus provisional data.
- `lat.md/error-model.md` — stable code sets that are already named and must not be re-inlined.

From these documents first, learn which numeric values are calibrated, which are frozen for comparability, and which are merely local thresholds, so extraction never invents a new authority.

## 2. Adopt the role

Adopt the perspective of a senior engineer extracting constants without changing any value or computation. A literal is only extracted into the owning module; you must not invent calibrated values, merge genuinely different thresholds, or relocate a constant across an architecture boundary. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the extraction loop

Work module by module and replace literals that carry meaning:

1. **Find meaningful literals** — flag numeric and string literals used in comparisons, thresholds, tolerances, windows, units, and result-code strings.
2. **Check for an existing owner** — search for an already-named constant in the domain module or `lat.md/` docs; if one exists, use it instead of creating a duplicate.
3. **Extract in place** — define the constant in the module that owns the rule, give it a Purpose/Owner/Sync comment with units and calibrated/provisional status, and reference it from every use.
4. **Keep frozen values frozen** — preserve exact values for hash order, system order, phase windows, and catalog anchors; do not round or "improve" them.
5. **Update documentation** — add a `// @lat:` backlink or a narrow `src/foo.ts#CONSTANT` section link where the constant becomes an architectural anchor.
6. **Validation** — run `bun run types`, `bun run lint`, `bun run check`, and `bun run reference:check` to prove the reference year and golden hashes are unchanged.

## 4. Verify reality against intent in the codebase

Confirm each literal's meaning from the implementation and docs before naming it:

- `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS` — frozen calendar and phase constants.
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/finance-system.ts#createFinanceSystem` — hash-order literals.
- `src/farmbench/core/rng.ts#RNG_STREAMS`, `src/farmbench/core/errors.ts#ERROR_CODES`, `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` — named streams and codes.
- Catalog thresholds that are `estimate`/`low` must keep their provenance block, not be promoted to truth.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated — in particular, do not merge two similar-looking constants without proving they are the same rule. Do not touch the audit folders (`prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, `agent-*`) and do not change any calibrated value, golden hash, or reference-year result.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/named-constants-extraction/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed extractions in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun run check`, `bun run reference:check`, and `lat check` output as evidence that every value and behavior is unchanged.
