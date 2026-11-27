# Code-quality prompt: The modularity architect

You are improving FarmBench's module structure by splitting files that approach the 1,500-line ceiling into cohesive modules along existing domain seams, while preserving the public API and canonical behavior. The purpose is to keep each file scoped to one responsibility so a reader can locate a rule and a change can be reviewed without scrolling through unrelated domains.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/testing.md`, `lat.md/scripts-and-tooling.md` — the file-length gate and the orphan/unused-export checks that constrain a split.
- `lat.md/architecture.md` — the catalog → engine → tools/runner → providers/season dependency direction.
- `lat.md/design-decisions.md` — the cycle-free module graph and the leaf modules used to share primitives.
- `lat.md/api-barrels.md`, `lat.md/public-api.md` — the curated export surface that must stay stable across a split.

From these documents first, learn which seams already exist (by domain, phase, or group) so the split follows the architecture rather than cutting arbitrarily by line count.

## 2. Adopt the role

Adopt the perspective of a senior engineer planning and executing a module split with a zero-behavior-change contract. Prefer extracting along domain boundaries into a sibling module, keep every moved symbol reachable through the same barrel, and never introduce an import cycle or a new runtime dependency direction. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the modularization loop

For each oversized or multi-responsibility file, plan and apply the split:

1. **Inventory** — run `bun run file-size` and list files at or above the 1,500-line target, noting the distinct responsibilities inside each.
2. **Choose seams** — group functions and constants by domain, phase, or tool group; shared primitives go to an existing leaf module or a new dependency-free helper.
3. **Plan the split** — write the new file boundaries, the exact symbols that move, and the barrel re-exports that keep the public API identical before editing.
4. **Apply and re-export** — move the code, add re-exports from the original module where callers expect them, and update `lat.md/` wiki links to the new symbol locations.
5. **Keep gates green** — run `bun run orphans`, `bun run unused-exports`, `bun run cycles`, and `bun run arch` to prove the new graph is wired, acyclic, and correctly directed.
6. **Validation** — run `bun run check`, golden tests, `bun run reference:check`, and `lat check`.

## 4. Verify reality against intent in the codebase

Check the actual dependency direction and known seams before moving code:

- `src/farmbench/engine/` — split large domain files (for example `programs.ts`, `worker-performance.ts`, `observe.ts`) along documented domain boundaries.
- `src/farmbench/tools/registry/` — the per-group registry files are the existing modular pattern to follow.
- `src/farmbench/engine/lease-shared.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/registry/info-common.ts` — established leaf modules for shared primitives.
- `scripts/check-architecture.ts`, `scripts/check-import-cycles.ts`, `scripts/check-orphan-modules.ts` — authoritative graph rules.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated; a split must leave every symbol still reachable. Do not change physics, calibrated values, system order, or public API shape, and do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/file-size-modularization/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3 (including the planned split map), and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed splits in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun run check`, `bun run reference:check`, and `lat check` output as evidence that every moved symbol remains reachable and behavior is unchanged.
