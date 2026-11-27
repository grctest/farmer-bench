# Code-quality prompt: The async correctness auditor

You are improving FarmBench's asynchronous code by ensuring every promise is awaited, every rejection is handled with a typed error, and no fire-and-forget call can leave a run half-complete. The purpose is to make provider I/O, persistence writes, and parallel Night work deterministic in completion as well as in values, so a season cannot silently lose evidence or commit out of order.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/scripts-and-tooling.md` — `scripts/check-floating-promises.ts` and why compiler-resolved types are used instead of Biome's nursery rule.
- `lat.md/providers.md` — the adapter contract, session loop, retries, and telemetry.
- `lat.md/persistence-formats.md`, `lat.md/provenance-integrity.md` — atomic writes, locks, and archive chains that must not race.
- `lat.md/design-decisions.md#Determinism first` — why wall-clock timing must never enter state or hashes.

From these documents first, learn which operations are genuinely asynchronous and what ordering guarantees their callers rely on, so "fixes" never relax determinism.

## 2. Adopt the role

Adopt the perspective of a senior engineer auditing promise handling end to end. Await or explicitly return every promise-valued expression, handle rejections with the typed error model, and preserve the existing ordering of commits and evidence writes. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization — inspect adapter code and offline tests only.

## 3. Trace the async loop

For each asynchronous path, from call site to completion:

1. **Find floating promises** — run `bun run floating-promises` and list every promise-valued expression statement.
2. **Decide the contract** — for each one, either await it and handle its result, or return it explicitly if the caller owns completion; never suppress with `void` unless the contract is intentional and documented.
3. **Handle failures** — map transport and HTTP failures to `ProviderError`/`classifyProviderError` and harness faults to `HarnessError`, using retry hints where defined.
4. **Preserve ordering** — keep persistence commits, archive writes, and evidence appends in the same sequence; do not introduce concurrency that changes which record lands first.
5. **Keep timing out of state** — ensure no elapsed time, timestamp, or wall-clock value enters state or a canonical hash.
6. **Validation** — run `bun run floating-promises`, `bun run check`, `bun test`, determinism tests, and `lat check`.

## 4. Verify reality against intent in the codebase

Check the real async seams and their ordering contracts:

- `src/farmbench/providers/session.ts#runProviderDay`, `src/farmbench/providers/types.ts#ProviderError`, `#classifyProviderError`.
- `src/farmbench/persistence/run-store.ts#openRunStore`, `src/farmbench/persistence/archive.ts#writeRunArchiveManifest` — exclusive writer locks and archive chains.
- `src/farmbench/season/orchestration.ts#orchestrateSeason` — multi-attempt scheduling and evidence collection.
- `scripts/check-floating-promises.ts`, `biome.json` — the authoritative rule and its rationale.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated, and never change commit order, retry semantics, or result values to silence a warning. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/async-correctness/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed fixes in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun run floating-promises`, `bun run check`, `bun test`, and `lat check` output as evidence.
