# Code-quality prompt: The type-contract hardener

You are improving FarmBench's compile-time safety by replacing `any`, non-null assertions, and unsafe casts with proper narrowing, and by adding `expect-type` contracts where project imports could silently become `any`. The purpose is to make type regressions fail the type gate instead of surfacing as runtime `undefined` in the middle of a long season.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md`, `CONTRIBUTING.md`, and `tsconfig.json` in the root of the project. Focus especially on:

- `lat.md/design-decisions.md` — "Compile-time strictness": `noImplicitReturns`, `noUnusedLocals`, `noPropertyAccessFromIndexSignature`, bracket access on open bags, and `errorMessage`.
- `lat.md/testing.md` — the `Compile-time type contracts` block required at the end of each suite.
- `lat.md/public-api.md`, `lat.md/error-model.md` — discriminated unions and closed literal types that callers should narrow, not cast.
- `lat.md/core-primitives.md` — branded and frozen primitives whose exact types should be pinned.

From these documents first, learn which values are open bags, which key sets are closed, and where narrowing is expected, so the hardening follows the project's strictness model.

## 2. Adopt the role

Adopt the perspective of a senior TypeScript engineer tightening types without changing runtime behavior. Prefer `typeof`/`??` guards and closed interfaces over non-null assertions, keep tool `input` access in bracket form where it is an open bag, and do not widen a public type to silence an error. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the hardening loop

For each unsafe type escape, replace it with a compile-time contract:

1. **Find escapes** — scan `src/` and `tests/` for `any`, `!` non-null assertions, `as` casts, and `@ts-ignore`/`@ts-expect-error` comments.
2. **Classify the seam** — decide whether the value is an open bag (use bracket access with `typeof` and `??` guards) or a closed key set (add named fields to an interface such as `TickSystemContext` or `FinanceNightContext`).
3. **Normalize unknowns** — replace caught-value casts with `errorMessage` so a thrown non-`Error` never becomes `undefined`.
4. **Narrow unions** — use the existing discriminators and helper predicates on tool envelopes and result codes instead of casts.
5. **Add type guards** — ensure each test file ends with a `Compile-time type contracts` block asserting its imports are not `any`, and pin exact contracts for branded/frozen primitives.
6. **Validation** — run `bun run types`, `bun run lint`, `bun run check`, and `bun test`.

## 4. Verify reality against intent in the codebase

Check the authoritative type definitions before editing:

- `tsconfig.json` — the enabled strict flags that define what is already disallowed.
- `src/farmbench/core/errors.ts#errorMessage`, `#HarnessFault`, `#harnessFaultFrom` — unknown-to-string normalization and bounded fault records.
- `src/farmbench/runner/dispatcher.ts#ToolEnvelope`, `#isSuccessfulEnvelope`, `#isFailedEnvelope` — discriminated tool results.
- `src/farmbench/tools/tool-codes.ts#ToolResultCode`, `#requireToolResultCode` — closed code union and narrowing seam.
- `src/farmbench/engine/tick.ts#TickSystemContext`, `src/farmbench/engine/finance/night-context.ts#FinanceNightContext` — closed context interfaces.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated, and do not change runtime behavior to satisfy the compiler. Do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs, and do not loosen `tsconfig.json` flags or weaken tests to pass the gate.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/type-contract-hardening/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed type changes in `findings-and-fixes.md` only (do NOT apply to source) and attach `bun run types`, `bun run check`, and `bun test` output as evidence.
