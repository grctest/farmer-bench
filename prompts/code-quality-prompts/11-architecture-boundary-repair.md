# Code-quality prompt: The layer-boundary guardian

You are improving FarmBench's module architecture by repairing dependency-direction violations and runtime import cycles so the documented layer order is actually enforced by the code. The purpose is to keep engine, tools, runner, providers, season, persistence, and catalog independent enough that a change in one layer cannot silently corrupt another.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/architecture.md#Module layers` — the catalog → engine → tools/runner → providers/season direction and persistence placement.
- `lat.md/design-decisions.md#Cycle-free module graph` — leaf modules and context-supplied dependencies as the sanctioned fixes.
- `lat.md/scripts-and-tooling.md`, `lat.md/testing.md` — `check-architecture.ts`, `check-import-cycles.ts`, and `check-orphan-modules.ts`.
- `lat.md/tool-plumbing.md`, `lat.md/state-seams.md` — where handlers and state modules are supposed to live.

From these documents first, learn the permitted direction and the approved patterns for sharing behavior, so repairs follow the architecture instead of adding new shortcuts.

## 2. Adopt the role

Adopt the perspective of a senior engineer restoring architectural integrity. Fix a violation by moving a shared primitive to a leaf module or by passing the dependency through an existing context object — never by adding a reverse import or a dynamic import that hides the cycle. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the boundary loop

For every reported violation, repair the dependency while preserving behavior:

1. **Collect violations** — run `bun run arch`, `bun run cycles`, `bun run orphans`, and `bun run orphans` output review; record each offending import edge.
2. **Classify the edge** — decide whether it is a true layer violation, a runtime cycle, or an unwired module that should be reachable through a barrel.
3. **Apply the sanctioned fix** — relocate shared constants/functions to a leaf module, or inject the behavior through a context such as `LivestockHerdTickContext` rather than importing back up the graph.
4. **Preserve contracts** — keep exported names reachable from the same barrel and keep tick-system registration and canonical order unchanged.
5. **Update documentation** — move the `// @lat:` backlink and any `lat.md/` wiki link to the new symbol location, keeping link specificity narrow.
6. **Validation** — run `bun run arch`, `bun run cycles`, `bun run orphans`, `bun run check`, golden tests, and `lat check`.

## 4. Verify reality against intent in the codebase

Check the real import graph and the known seams before moving anything:

- `src/farmbench/engine/**` must not import from `tools`, `providers`, `runner`, `observe`, or `persistence` (bare or relative).
- `src/farmbench/engine/lease-shared.ts`, `livestock-constants.ts`, `labour-ramp.ts`, `compliance-constants.ts`, `src/farmbench/tools/registry/info-common.ts` — established leaf modules.
- `src/farmbench/engine/livestock-tick.ts#LivestockHerdTickContext` — the context-injection pattern for owner-module functions.
- `scripts/check-architecture.ts`, `scripts/check-import-cycles.ts`, `scripts/check-orphan-modules.ts`, `tests/unit/architecture.test.ts` — the authoritative rules.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated. Do not change physics, system order, or public API shape, and do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/architecture-boundary-repair/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3 (including the before/after import graph), and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed repairs in `findings-and-fixes.md` only (do NOT apply to source) and attach all architecture-gate and `lat check` output as evidence.
