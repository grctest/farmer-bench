# Code-quality prompt: The documentation-as-snapshot reconciler

You are reconciling FarmBench's human-facing documentation with what the code actually implements, so `README.md` and `lat.md/` read as a focused snapshot of current behavior rather than a mixture of intent, plans, and stale claims. The purpose is to prevent a future agent or operator from trusting documentation that overstates readiness or points at behavior that no longer exists.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `README.md` — the shipped-command and readiness claims (no-op `run`, `scripted_farm_year`, `season`, validity gates).
- `lat.md/lat.md` — the graph index and its promise to describe implemented state.
- `lat.md/cli-and-operations.md`, `lat.md/cli-commands.md` — the command surface the README advertises.
- `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/testing-readiness.md` — what is proven versus proposed.

From these documents first, build a list of concrete claims about commands, gates, and behavior that can be checked against source and tests.

## 2. Adopt the role

Adopt the perspective of a documentation owner whose job is accuracy, not optimism. You may edit `README.md` and `lat.md/` prose; you must not weaken a gate, delete a test, or change code to make a claim true. Use a fixed seed (for example `--seed 1`) when verifying command behavior, and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the reconciliation loop

For every documented claim, find the implementation that proves or disproves it and correct the docs:

1. **Claim inventory** — extract every behavioral and readiness claim from `README.md` and `lat.md/` into a checklist.
2. **Evidence check** — trace each claim to a source symbol or test; mark it as implemented, partially implemented, or planned.
3. **Rewrite stale claims** — reword anything that describes intent as if it were shipped, and move hypothetical designs out of `lat.md/` as required by the project instructions.
4. **Section hygiene** — confirm every section has a leading paragraph of at most 250 characters and that no section is an empty heading with children only.
5. **Link continuity** — keep all wiki links valid after rewrites; update `lat.md/navigation.md` where a subsystem moved or was renamed in prose.
6. **Validation** — run `lat check`, `bun run check`, and the CLI commands the README advertises (`farmbench --help`, `catalog check`, `smoke`, `run`) at a fixed seed.

## 4. Verify reality against intent in the codebase

Check the claims against the actual entry points and gates rather than against other prose:

- `src/farmbench/cli.ts` and `src/farmbench/runner/play.ts` — which commands and drivers really exist.
- `src/farmbench/validity/gates.ts#evaluateValidityGates`, `src/farmbench/validity/methodology.ts#METHODOLOGY_CHECKS` — what publication actually requires.
- `src/farmbench/engine/facade.ts#createRun`, `src/farmbench/engine/tick.ts#runTick` — what a run does by default.
- `scripts/check-*.ts` and `package.json` — which structural gates the `check` script really runs.

## 5. Scope guardrails

Keep scope to documentation accuracy. Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated. Do not edit `plans/`, `deferred/`, generated instruction files, or the audit output folders (`prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, `agent-*`), and do not "fix" a gap by loosening a gate or deleting a test.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/documentation-state-reconciliation/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3 (including the claim checklist with implemented/partial/planned status), and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed documentation edits in `findings-and-fixes.md` only (do NOT apply to source) and attach `lat check` and `bun run check` output as evidence.
