# 02 · Declared surface: `providerVisibleTools()` and `exportToolSchemas()`

## What the docs say

`lat.md/tools.md#Tool registry` (lines 9-15) and
`lat.md/public-api.md#Tool envelopes` (lines 19-25) describe one immutable
registry, a provider-visible projection that hides placeholders, and a schema
export that is the provider-facing view. `lat.md/tool-domains.md#Registry groups`
adds that `availableToolsForState` is the second filter (phase, prerequisites,
farm state), and `providerToolsForSession` is what a provider actually receives.

## What the code does

- `isAgentAdmitted` (`src/farmbench/tools/registry.ts:962-964`) is the single
  admission authority: `placeholder !== true && agentSafe !== false`.
- `providerVisibleTools()` (`registry.ts:968-970`) = `TOOL_REGISTRY` plus alias
  entries, filtered by `isAgentAdmitted`.
- `exportToolSchemas()` (`registry.ts:1157-1218`) = `providerVisibleTools().map(tool => ({ name: tool.name, ... }))`
  (line 1171), cached in `SCHEMA_CACHE`.
- `availableToolsForState` (`registry.ts:1053-1088`) is the real per-round
  allowlist used by the dispatcher; `providerToolsForSession`
  (`src/farmbench/providers/prompt.ts:1070-1088`) filters `exportToolSchemas()`
  by `availableTools(session)` and dedupes by name.

## What works

- One admission authority is genuinely shared by the prompt, the schema export
  and dispatch; aliases are exported and dispatcheable
  (`tests/unit/tools/tool-name-surface.test.ts:57-86`).
- No placeholder tools exist in this tree (`rg 'placeholder: true'` finds none),
  and no tool is marked `agentSafe: false`, so today the admitted set is the
  whole registry plus aliases.

## What is broken or missing

**The "declared" list and the "exposed" list are the same list.** Because
`exportToolSchemas()` iterates `providerVisibleTools()`, the two inputs to
`measureToolBoundary` (`src/farmbench/validity/capabilities.ts:289-302`) are
identical by construction at every live call site:

- `src/farmbench/validity/evidence.ts:488-489`
- `src/farmbench/validity/production-verifiers.ts:113-114`
- `src/farmbench/validity/capabilities.ts:313-314` (`measureLiveToolBoundary`)

The test `tests/unit/tools/tool-name-surface.test.ts:65-70` asserts
`undeclared == []`, `missing == []`, `declaredToolsOnly == true`; it can never
observe anything else. The dashboard route
`src/_elysia/app/src/routes/runs.ts:188-194` publishes the same tautology as the
run's "security" section.

A real undeclared tool would have to enter through an adapter or a second
registry path, not through `TOOL_REGISTRY`; the comparison never looks at the
adapter's per-phase surface (`providerToolsForSession`) or at dispatch admission
(`availableToolsForState`), so it could not see one anyway.

## Fixes

- Compare against an independently produced list. Options, in increasing
  strength:
  1. Declared: `providerVisibleTools()`. Exposed: the union over all phases of
     `availableToolsForState(openingState, phase)` plus the aliases admitted by
     dispatch. That at least proves dispatch never admits a name outside the
     registry.
  2. Capture the actual `ProviderTool[]` handed to each adapter
     (`providerToolsForSession`) in a session fixture and compare its names to
     the declared list, so an adapter that injects a tool is caught.
  3. Keep a committed snapshot of the declared surface
     (`api-manifest.json` already pins exports) and fail when the live list
     drifts, so a new tool must be reviewed rather than silently appearing on
     both sides of the comparison.
- Add a negative unit test that feeds `measureToolBoundary` lists that differ
  (already present in `tests/unit/validity/recompute.test.ts:213-243`) **and** a
  test on `measureLiveToolBoundary` that mocks one side. The current live test
  only restates the construction.
