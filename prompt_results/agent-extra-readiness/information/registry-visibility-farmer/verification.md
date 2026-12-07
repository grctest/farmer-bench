# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. No dispatcher probe, model provider, `bun test`, check chain, or lat CLI was run. Runtime evidence: **not re-probed**.

## What was verified

- `get_info_network` and `scout_field_visit` are registered with `phase: '*'` and no `available` predicate (`src/farmbench/tools/registry/observe.ts:1521-1536`; `src/farmbench/tools/registry/info-economy.ts:589-596`).
- Neither is in `LIVESTOCK_ONLY_TOOLS`, so `availableToolsForState` keeps them in every phase (`src/farmbench/tools/registry.ts:734-770`).
- Admission in `invokeToolCore` requires membership in `availableToolsForSession`, so the callable set equals the advertised set (excluding the 200-name text cap) (`src/farmbench/runner/dispatcher.ts:1208-1237`).
- `get_info_network` is read-only by `get_` prefix and is admitted in reflection; `scout_field_visit` is not read-only and is excluded from reflection consistently (`src/farmbench/tools/registry-types.ts:128-131`; `src/farmbench/runner/dispatcher.ts:515-528`).
- `providerVisibleTools` has no provider-path caller (`src/farmbench/tools/registry.ts:773-780`).
- `canonicalToolCode` normalizes result codes (`src/farmbench/tools/tool-codes.ts:898-903`).
- No `placeholder: true` entries exist under `src/farmbench/tools`.

## What was not verified

- Actual registry size and whether the two info tools fall inside the 200-name text slice for the fixed setup.
- A live `--seed 1` invocation of `get_info_network` and `scout_field_visit` returning `ok` envelopes.
- Whether scouting changes a season-level decision in a 365-day run.

## rg / grep queries used

- `get_info_network|scout_field_visit` scoped to `src/farmbench/tools/registry/observe.ts` and `info-economy.ts`.
- `providerVisibleTools` over `src/farmbench`.
- `export function availableToolsForState|export function providerVisibleTools|export function toolsForPhase|export function findTool` in `registry.ts`.
- `export function canonicalToolCode|LEGACY_TOOL_CODE_ALIASES` in `tool-codes.ts`.
- `canonicalToolCode\(` over `src/farmbench`.
- `placeholder: true` and `agentSafe: false` over `src/farmbench/tools`.
- `available:|placeholder:` over `src/farmbench/tools/registry/observe.ts`.
- `function availableTools|availableTools\(` over `src/farmbench/runner`.

## Evidence summary

| Claim | Class |
| --- | --- |
| Info tools declared and ungated in all phases | source-verified |
| Discovery and admission share one set | source-verified |
| `providerVisibleTools` not on provider path | source-verified |
| `canonicalToolCode` is result-code only | source-verified |
| Live info-tool envelopes | not re-probed |
