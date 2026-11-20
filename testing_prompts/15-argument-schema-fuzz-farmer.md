# Testing prompt: The argument / schema fuzz farmer

This is **not** a production strategy. It is a tool-surface test: send malformed, aliased, mixed-case, oversized, and missing arguments to every agent tool and check that validation is predictable, errors are stable, and no handler crashes the session. Expected validation rejections are successful outcomes; opaque crashes or silent acceptance are findings.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/tool-domains.md` — Registry groups, dry run, result codes, schema fallbacks, argument normalization.
- `lat.md/tools.md` — Tool registry and provider-facing schema view; `lat.md/error-model.md` — taxonomy and boundaries.
- `lat.md/public-api.md` — Tool envelopes; `lat.md/runner-internals.md` — tool validation and guards.
- `lat.md/tool-catalog.md` — all tool groups to enumerate.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what the documented argument contract is.

## 2. Test objective

Adopt the perspective of a fuzzing client enumerating the tool registry and calling every tool with: no arguments, only `action`, snake_case vs camelCase aliases, wrong types, out-of-range numbers, unknown enum values, oversized strings/arrays, duplicate keys, and required-argument alternatives left blank. Compare the provider-visible schema (`exportToolSchemas`) with what dispatch actually accepts. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Schema coverage** — tools without hand-written schemas use closed fallback schemas; identify any tool still reduced to `['action']` that needs real arguments.
2. **Alias normalization** — snake_case/camelCase id aliases normalize before handlers; copied argument keys do not become validation failures.
3. **Error stability** — rejections map to canonical codes via `canonicalToolCode`/`classifyToolError`, with `ok`/`rejected`/`error` status consistent.
4. **Boundaries** — invalid enum/number/array sizes rejected without throwing; no session crash or half-applied mutation.
5. **Envelopes** — failed calls return `ToolFailureData`, successful calls preserve typed data; `isFailedEnvelope`/`isSuccessfulEnvelope` narrow correctly.
6. **Phase/availability** — tools report phase and availability gating consistently with `isToolAvailableInPhase`.
7. **Discoverability** — rejections name the enabling tool where one exists, instead of a bare `NOT_FOUND`.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/tools/input-schema-fallbacks.ts` (`ALL_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME`, `toolArgSchema`), `src/farmbench/tools/input-schema-fallbacks.json`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`.
- `src/farmbench/tools/registry-types.ts` (`TOOL_ARG_ALIASES`, `normalizeToolArgKeys`, `isToolAvailableInPhase`, `toolStatusForCode`), `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `exportToolSchemas`, `providerVisibleTools`, `toolAcceptsDryRun`, `DRY_RUN_DOMAINS`).
- `src/farmbench/tools/tool-codes.ts` (`CANONICAL_TOOL_ERROR_CODES`, `canonicalToolCode`, `classifyToolError`, `BOUNDARY_RESULT_CODES`, `LEGACY_TOOL_CODE_ALIASES`), `src/farmbench/runner/dispatcher.ts` (`ToolEnvelope`, `ToolFailureData`, `isFailedEnvelope`, `isSuccessfulEnvelope`, `invokeToolCore`).
- `src/farmbench/tools/registry/` and `src/farmbench/tools/livestock/` — enumerate tool names and handler argument surfaces, flagging mismatches.
- `src/farmbench/api-manifest.json`, `src/farmbench/public/ops-runner.ts`, `src/farmbench/engine/error-model`/`core/errors.ts`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not edit schemas or fixtures to make malformed calls pass; record every mismatch as a finding. Keep the run provider-free.

## 6. Deliverables

Create a new folder named `testing-readiness/argument-schema-fuzz-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per tool domain, citing the relevant `lat.md` docs and source files, recording accepted/rejected inputs and codes, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
