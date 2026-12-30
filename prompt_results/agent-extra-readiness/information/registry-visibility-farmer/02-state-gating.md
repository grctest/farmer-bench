# 02 — State gating

## Question

Does `availableToolsForState` filter by phase and farm state without hiding callable tools?

## Contract

- `lat.md/tool-domains.md#Registry groups` — after phase lookup, `availableToolsForState` applies each entry's `available(state)`, checks `prerequisite` domains, blocks `hire_contractor` when external labour is disabled, and hides the livestock-only set until the livestock domain exists.
- `lat.md/tool-catalog.md` — the catalog is a superset; `availableToolsForState` is the filter that makes the advertised list match the current state.
- `lat.md/tools.md#Tool registry` — `availableToolsForState` is the second authority after the immutable registry; `invokeTool` decides admission for one call.

## Live-caller chain

```
availableToolsForState (src/farmbench/tools/registry.ts:1092)
  └─ availableToolsForSession (src/farmbench/runner/dispatcher.ts:558)
       ├─ invokeToolCore admission check (src/farmbench/runner/dispatcher.ts:1338)
       │    └─ rejects any name not in this list
       ├─ availableTools() (src/farmbench/runner/dispatcher.ts:1759) → prompt/native schema names
       └─ envelope `availableTools` field (src/farmbench/runner/dispatcher.ts:758)
```

`availableToolsForState` also includes aliases whose canonical tool is admitted (`registry.ts:1135`), using `resolveToolName`.

## Filters actually applied (source-verified)

- `isAgentAdmitted(tool)` at `registry.ts:1101` (`placeholder !== true && agentSafe !== false`).
- `tool.available(state)` at `registry.ts:1102`.
- `hasDomain(state, tool.prerequisite)` at `registry.ts:1104–1108`.
- `hire_contractor` when `!externalLaborAllowed(state)` at `registry.ts:1109–1111`.
- `LIVESTOCK_ONLY_TOOLS` gate at `registry.ts:1112–1131`.
- Alias admission parity at `registry.ts:1134–1138`.

Neither `get_info_network` nor `scout_field_visit` carries an `available` predicate, a `prerequisite`, or membership in `LIVESTOCK_ONLY_TOOLS`; only `isAgentAdmitted` and phase apply to them.

## Reflection window

`availableToolsForSession` (`dispatcher.ts:558–576`) narrows reflection to `memory`, `end_day`, `reflect` and `isReadOnlyTool(tool)`. `isReadOnlyTool` (`tools/registry-types.ts:131`) treats any `get_*` name as read-only, so `get_info_network` stays; `scout_field_visit` does not start with `get_` and is not marked `readOnly`, so it is hidden.

## Probe evidence (`runtime-probed`, seed 1)

`probes/probe-registry-visibility.seed1.out`:

| Phase | `availableToolsForState` | `availableTools(session)` | `availableToolsForState` equals session |
|---|---|---|---|
| morning | both true | both true | true |
| afternoon | both true | both true | true |
| evening | both true | both true | true |
| reflection (simulated) | `get_info_network` true, `scout_field_visit` false | same | n/a |

`probes/probe-decision-effect.seed1.out`: reflection `listedNetwork: true`, `listedScout: false`, `networkCall: OK`, `scoutCall: PHASE_NOT_ALLOWED`.

`probes/probe-night-gating.seed1.out` (finding 1): at a forced night clock, `availableToolsForState` lists 223 tools including `scout_field_visit`; `invokeTool` returns `PHASE_NOT_ALLOWED`. `availableToolsForState` does not read `isInteractivePhase` (`src/farmbench/engine/clock.ts:153`), which the dispatcher checks at `dispatcher.ts:1285`.

## What works

- `availableToolsForState` is the live admission authority for discovery: the advertised set equals the dispatcher-admitted set in morning, afternoon and evening.
- Neither information tool is wrongly hidden by a state predicate or prerequisite.
- Aliases follow the canonical tool's phase/state gate.

## What is broken or missing

- **Finding 1 (Medium):** non-interactive night gating is missing from `availableToolsForState`/`availableToolsForSession`, so a night-state session advertises mutation tools, including `scout_field_visit`, that return `PHASE_NOT_ALLOWED`. See [findings-and-fixes.md](findings-and-fixes.md#1-night-phase-discovery-advertises-mutation-info-tools-that-reject).

## Evidence classes

`source-verified`: `availableToolsForState` and its caller chain; reflection filter.
`runtime-probed`: equality of discovery and session sets across M/A/E; reflection and night probes.
`unit-test`: `tests/unit/tools/tool-name-surface.test.ts` passes phase parity and alias gate tests.

