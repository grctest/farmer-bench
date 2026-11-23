# Stage 6 — Canonical alias

## Question

Does `canonicalToolCode` resolve any advertised alias to the canonical tool name?

## Intended contract (docs)

`lat.md/tool-domains.md#Result codes:23` names `canonicalToolCode` as normalizing aliases, and `lat.md/error-model.md#Tool result codes:17` repeats it alongside `classifyToolError`. `tool-codes.ts:17` describes mapping `NOT_FOUND` "through `canonicalToolCode`". There is no documented tool-**name** alias resolver.

## What works

- `canonicalToolCode` is a real, correct function: `src/farmbench/tools/tool-codes.ts#canonicalToolCode:511-517` returns canonical codes as-is and maps legacy aliases via `LEGACY_TOOL_CODE_ALIASES`. Probe: `UNKNOWN_TOOL → NOT_FOUND`, `NOT_FOUND → NOT_FOUND`, `INSUFFICIENT_FUNDS → INSUFFICIENT_CASH`.
- It is exported through `src/farmbench/public/` barrels and covered by `tests/unit/tools/boundary.test.ts:103-105,281`.

## What is broken or missing for an AI agent

- **`canonicalToolCode` normalizes result codes, not tool names.** The audit premise ("resolve any advertised alias to the canonical tool name") is false: feeding it a tool name returns the same string. There is no `canonicalToolName` anywhere in discovery or dispatch.
- **The published helper has no live production caller.** A repository-wide grep found only its own definition, a doc comment (`tool-codes.ts:17`), and test references (`tests/unit/tools/boundary.test.ts:37,103-105,281`). Its siblings `isKnownToolCode` and `requireToolResultCode` ARE live — `dispatcher.ts#envelope:601` calls `requireToolResultCode(code)`, which calls `isKnownToolCode` (`tool-codes.ts:503-528`). The dispatcher bypasses `canonicalToolCode` entirely, so handler codes are never alias-normalized at the boundary despite the docs implying they are.
- **Tool-name ambiguity is real and unresolved.** `scout_field` (`field-work.ts:441`) and `scout_field_visit` (`info-economy.ts:522`) are two distinct registered tools with different data paths; no alias maps one to the other. An agent that calls the "wrong" scouting tool gets different decision semantics with no canonicalization or redirect.

## Fix

1. Wire `canonicalToolCode` into the dispatcher boundary: in `requireToolResultCode` (or immediately before `toolStatusForCode` in `dispatcher.ts#envelope:594-601`), normalize the code via `canonicalToolCode(code)` before validation/status mapping, and add a regression test that a legacy alias maps to its canonical code through `invokeTool`.
2. If tool-name aliases are actually intended, add an explicit `canonicalToolName(name)` used by `findTool`/`invokeToolCore` so advertised aliases (e.g. `scout_field` ↔ `scout_field_visit`) resolve consistently; otherwise remove `canonicalToolCode` from `lat.md/tool-domains.md#Result codes` and the public barrel to avoid advertising dead plumbing.

## Evidence citations

`src/farmbench/tools/tool-codes.ts#canonicalToolCode:511-517`, `#requireToolResultCode:503-508`, `#isKnownToolCode:520-528`, `tool-codes.ts:17`; `src/farmbench/runner/dispatcher.ts#envelope:587-620`; `tests/unit/tools/boundary.test.ts:37,103-105,281`; `lat.md/tool-domains.md#Result codes:23`, `lat.md/error-model.md#Tool result codes:17`; `--seed 1` probe `probes/out-visibility.json` field `canonicalProbe`.
