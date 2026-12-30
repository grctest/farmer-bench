# 06 — Canonical alias

## Question

Does `canonicalToolCode` resolve any advertised alias to the canonical tool name?

## Answer and contract correction

**No — `canonicalToolCode` is a result-code normalizer, not a tool-name resolver.** The prompt's stage-6 wording conflates two different authorities documented separately in `lat.md`:

- `lat.md/tool-domains.md#Result codes` — `canonicalToolCode` normalizes legacy result codes (e.g. `INSUFFICIENT_FUNDS` → `INSUFFICIENT_CASH`).
- `lat.md/tools.md#Tool contracts and perception` — tool-name aliases are normalized by `resolveToolName` / `TOOL_NAME_ALIASES`; enabling-tool hints use `resolveEnablingTool` / `ENABLING_TOOL_NAME_ALIASES`.

## Source trace

| Symbol | Location | Live callers | Behaviour |
|---|---|---|---|
| `TOOL_NAME_ALIASES` | `src/farmbench/tools/registry.ts:974` | `resolveToolName` (`registry.ts:981`) | merges `ENV_TOOL_NAME_ALIASES` + `CONSULTATION_TOOL_ALIASES` (7 entries) |
| `resolveToolName` | `src/farmbench/tools/registry.ts:981` | `findTool` (`registry.ts:1040`), `availableToolsForState` (`registry.ts:1136`) | maps alias → canonical name |
| `findTool` | `src/farmbench/tools/registry.ts:1040` | `invokeToolCore` (`dispatcher.ts:1189`), `toolAcceptsDryRun`, validation | resolves alias definitions before dispatch |
| `ALIAS_TOOL_ENTRIES` | `src/farmbench/tools/registry.ts:986` | appended in `availableToolsForState` (`:1134`) | alias definitions carry the same handler and phase |
| `canonicalToolCode` | `src/farmbench/tools/tool-codes.ts:1053` | single live caller: `envelope` in `dispatcher.ts:730` | maps legacy result codes onto canonical families; unrelated to tool names |
| `resolveEnablingTool` | `src/farmbench/engine/enabling-tool-aliases.ts:7` | `engine/observe.ts:4966`, `observe-alerts.ts:3115` | maps historical enabling hints onto registered ids |

## Probe evidence (`runtime-probed`, seed 1)

`probes/probe-alias-and-phase.seed1.out`:

- `aliasCount: 7`; `resolvableAliases: 7`.
- All 7 aliases are published in evening discovery alongside their canonical tools (e.g. `get_field_weather->get_field_microclimate`, `request_consultation->manage_consultation`).
- Dispatching `get_field_weather` with `{ fieldId }`: `ok: true`, `code: OK`, `status: ok`, `foundTool: get_field_weather`, `canonical: get_field_microclimate`, listed in session discovery and present in `availableToolsForState`.
- Dispatching `request_consultation` lands on the alias's request-only schema (`VALIDATION_ERROR` listing the required specialist/topic/brief fields), proving it routed to the canonical `manage_consultation` handler rather than `UNKNOWN_TOOL`.
- `canonicalToolCode('INSUFFICIENT_FUNDS') === 'INSUFFICIENT_CASH'`, `canonicalToolCode('UNKNOWN_TOOL') === 'NOT_FOUND'`, `canonicalToolCode('get_field_weather') === 'get_field_weather'` (pass-through — it does not resolve tool names).

`probes/probe-alias-and-phase.seed1.out` also shows the phase-gated info tool `manage_consultation` (`M/A/E`) listed and returning `OK` for `action: 'status'` in morning, afternoon and evening.

## What works

- The real tool-name alias path (`resolveToolName` → `findTool`) resolves all 7 aliases in both discovery and dispatch.
- Alias entries inherit the canonical tool's phase and state gates (`availableToolsForState` only appends an alias when its canonical name was admitted).
- `canonicalToolCode` correctly normalizes result codes on every envelope and has a real live caller.

## What is broken or missing

- **Finding 5 (Info):** the prompt's stage-6 statement that `canonicalToolCode` resolves advertised tool-name aliases is incorrect. No runtime defect: the actual resolver is `resolveToolName`/`findTool`, and alias dispatch works. Fix is documentation/test wording: point alias checks at `resolveToolName`/`TOOL_NAME_ALIASES`, and keep `canonicalToolCode` scoped to result codes.

## Evidence classes

`source-verified`: symbol locations and callers.
`runtime-probed`: alias dispatch and canonicalization outputs from the seed-1 probe.
`unit-test`: `tests/unit/tools/tool-name-surface.test.ts` asserts every alias resolves, dispatches and follows phase/state gates (11 passing tests).

