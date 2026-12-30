# 02 Declared surface

## Scope

Enumerate `providerVisibleTools()` and `exportToolSchemas()` as the real declared/exposed lists.

## What the contract says

- `lat.md/tools.md#Agent tools` — `TOOL_REGISTRY` is the immutable superset, `providerVisibleTools` hides gated placeholders, `exportToolSchemas` projects the provider-facing schema view.
- `lat.md/validity-evidence.md#Automated evidence assembly` — "a measured tool boundary where declared tools come from `providerVisibleTools()` and exposed tools from `exportToolSchemas()`".

## Measured surface (seed 1, `probes/probe-02-declared-surface.seed1.ts`)

| Surface | Count | Source |
|---|---|---|
| `TOOL_REGISTRY` (`listTools()`) | 527 | `src/farmbench/tools/registry.ts#listTools` |
| `providerVisibleTools()` | 534 | `src/farmbench/tools/registry.ts#providerVisibleTools` (`TOOL_REGISTRY` + 7 `ALIAS_TOOL_ENTRIES`, filtered by `isAgentAdmitted`) |
| `exportToolSchemas()` | 534 | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Available in the current phase (`availableTools(session)`) | 521 | `src/farmbench/runner/dispatcher.ts#availableTools` |
| Committed docs manifest `docs/reference/tools.json` | 526 | `scripts/docs_tools.ts` output |

- `hiddenFromProvider: []` — no placeholder is provider-visible.
- `declaredNotExposed: []` and `exposedNotDeclared: []` — the two lists are identical, not merely equal in count.
- `measureLiveToolBoundary()` returns `declaredToolsOnly: true`, `undeclared: []`, `missing: []`.

## Works

- The provider-visible admission authority (`isAgentAdmitted`) is applied in one place and the export follows it, so a `placeholder` tool cannot be discovered by an agent (`tools.md#Tool registry`).
- The phase-gated `availableTools(session)` is narrower than the declared set and is what the dispatcher actually admits.

## Broken or missing for an AI agent

1. **The "declared" and "exposed" lists are not independent evidence.** `exportToolSchemas()` is literally `providerVisibleTools().map(...)` (`src/farmbench/tools/registry.ts` lines ~1208–1222), so enumerating both says nothing about a deployed/committed contract. There is no pinned tool-name manifest that V9 compares against — `docs/reference/tools.json` exists (toolCount 526) but is never read by `capabilities.ts` / `production-verifiers.ts`.
2. **The prompt slice is not the declared surface.** `src/farmbench/providers/prompt.ts` truncates `Available tools:` to `MAX_PROMPT_TOOL_NAMES` (200) with an explicit `(+N more in native schemas)` suffix. At seed 1 the observation showed 521 available tools, so a text-only agent sees at most 200 names; V9 does not treat the 200-name slice as a separate boundary.
3. **Drift is already visible in the committed manifest**: `docs/reference/tools.json` says `toolCount: 526` while the live registry has 527 (534 with aliases). Nothing in the gate can notice that because V9 never reads the manifest.
4. The 7 alias entries (`ALIAS_TOOL_ENTRIES`) are provider-visible but are not scanned by the capability probes, which iterate `listTools()` = `TOOL_REGISTRY` only (`src/farmbench/validity/capabilities.ts#probeNoSystemTools`, `#probeNoOracleTools`).

## Fix

- Derive "declared" from an independent committed artifact: regenerate and read the `docs/reference/tools.json` name set (or a dedicated `tool-allowlist.json`), and make `measureToolBoundary` compare the live `exportToolSchemas()` names to that commit; fail closed when the manifest is missing, as `validity.md#Independent verifiers` already promises for other gates.
- Iterate `providerVisibleTools()` (including aliases) in `probeNoSystemTools` and `probeNoOracleTools`, not `listTools()`.
- Treat the prompt tool-name slice as an explicit surface in `get_validity_status` (e.g. `promptToolSlice: { shown: 200, total: 521 }`) so an agent understands what it can see.

