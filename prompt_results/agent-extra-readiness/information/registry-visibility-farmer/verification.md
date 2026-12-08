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

## Enhancement pass

Re-derived every finding from current source and extended the provider-view check to the declared-versus-exposed boundary. Runtime remains unprobed.

- Re-verified: `get_info_network` (`tools/registry/observe.ts:1521-1536`, phase `'*'` at `:1527`) and `scout_field_visit` (`tools/registry/info-economy.ts:589-596`, phase `'*'` at `:595`) have no `available` predicate and are not in `LIVESTOCK_ONLY_TOOLS` (`tools/registry.ts:734-744`); `availableToolsForState` (`:747-771`) and admission (`runner/dispatcher.ts:512-529`, `:1208-1237`) share the same set; `providerVisibleTools` (`:778-780`) is called only by validity evidence (`validity/production-verifiers.ts:83`, `validity/capabilities.ts:245`, `validity/evidence.ts:444`); `canonicalToolCode` (`tools/tool-codes.ts:898-903`) is called at `runner/dispatcher.ts:683`; `visibleToolNames` slices at `MAX_PROMPT_TOOL_NAMES` (`providers/prompt.ts:322-366`).
- Newly checked: `measureToolBoundary` over the real lists (`validity/capabilities.ts:283-296`, `:305-343`) - `providerVisibleTools()` is a strict subset of `exportToolSchemas().map(s => s.name)` because the latter appends `request_consultation` and the six `ENV_TOOL_NAME_ALIASES` entries (`tools/registry.ts:856-859`; `tools/input-schema-fallbacks.ts:15-22`), so `declaredToolsOnly` is false and mandatory V9 (`validity/gates.ts:287-298`, `:930-952`) cannot pass. This is NEW-01; it contradicts the premise of the `v9-tool-boundary-security` report.
- Could not verify: registry size versus the 200-name text cap, live `ok` envelopes for the two info tools, and a season-level decision change from scouting. Runtime **not re-probed** (no dispatcher probe authorized).

Queries used (grep/read only):

```text
grep: providerVisibleTools
grep: canonicalToolCode
grep: declaredToolsOnly|measureToolBoundary
grep: name: 'get_field_weather'|...|name: 'request_consultation'
read: tools/registry.ts:100-300, :580-830, :843-907;
      providers/prompt.ts:310-379, :590-679, :1050-1077;
      runner/dispatcher.ts:500-544, :1200-1244, :1605-1636;
      tools/tool-codes.ts:880-919; validity/capabilities.ts:220-354;
      validity/production-verifiers.ts:70-129; validity/gates.ts:276-315, :920-953,
      tests/unit/validity/recompute.test.ts:120-159
```

Evidence classes: 4 confirmed + 1 new, all source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
